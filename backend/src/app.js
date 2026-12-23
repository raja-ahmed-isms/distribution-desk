import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import cookieParser from 'cookie-parser';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import PostgresRateLimitStore from './security/postgres-rate-limit-store.js';
import authRoutes from './routes/auth.js';
import dataRoutes from './routes/data.js';

const app = express();
const production = process.env.NODE_ENV === 'production';
const origins = (process.env.APP_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
if (!process.env.SESSION_SECRET || Buffer.byteLength(process.env.SESSION_SECRET) < 32) throw new Error('SESSION_SECRET must contain at least 32 bytes of random secret material');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
if (!production) { let dbHost=''; try { dbHost=new URL(process.env.DATABASE_URL).hostname; } catch { throw new Error('DATABASE_URL is invalid'); } if (!['127.0.0.1','localhost','[::1]','::1'].includes(dbHost)) throw new Error('Local development requires PostgreSQL on localhost; remote database hosts are blocked by default'); }
const mfaKeyValue = process.env.MFA_ENCRYPTION_KEY || '';
const mfaKey = /^[a-f0-9]{64}$/i.test(mfaKeyValue) ? Buffer.from(mfaKeyValue, 'hex') : Buffer.from(mfaKeyValue, 'base64');
if (mfaKey.length !== 32) throw new Error('MFA_ENCRYPTION_KEY must be 32 random bytes encoded as 64 hex characters or base64');
if (!production && (process.env.BIND_HOST || '127.0.0.1') !== '127.0.0.1' && process.env.ALLOW_LAN_BIND !== 'true') throw new Error('Local deployments must bind to 127.0.0.1 unless ALLOW_LAN_BIND=true is explicitly set');
if (production && origins.length === 0) throw new Error('APP_ORIGIN must contain the exact HTTPS frontend origin in production');
if (production && origins.some(origin => !origin.startsWith('https://'))) throw new Error('Production APP_ORIGIN values must use HTTPS');

// Only trust the hosting proxy when explicitly configured for your deployment.
const trustedProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (trustedProxyHops > 0) app.set('trust proxy', trustedProxyHops);
app.disable('x-powered-by');
app.disable('etag');
app.use(helmet({
  contentSecurityPolicy: production ? { directives: {
    defaultSrc: ["'self'"], baseUri: ["'self'"], frameAncestors: ["'self'"], objectSrc: ["'none'"],
    upgradeInsecureRequests: [],
  }} : false,
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'no-referrer' },
}));
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(cors({
  origin(origin, callback) {
    // Requests without Origin are allowed for health checks and same-origin/server-to-server clients;
    // browser credentialed cross-origin requests must match the explicit allowlist.
    if (!origin || origins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Bootstrap-Secret'],
  maxAge: 600,
}));
app.use(express.json({ limit: '5mb', strict: true }));
app.use(cookieParser());

const poolOptions = { connectionString: process.env.DATABASE_URL, max: Number(process.env.DB_POOL_MAX || 10), connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 };
if (production) {
  // Verify the database certificate. Never use rejectUnauthorized:false in production.
  poolOptions.ssl = { rejectUnauthorized: true, ...(process.env.DATABASE_CA_CERT ? { ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, '\n') } : {}) };
}
const pool = new pg.Pool(poolOptions);
pool.on('error', err => console.error('Database pool error:', err.message));
const PgStore = connectPgSimple(session);
app.use(session({
  name: production ? '__Host-dd.sid' : 'dd.sid',
  store: new PgStore({ pool, tableName: 'user_sessions', createTableIfMissing: true, pruneSessionInterval: 15 * 60 }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: { httpOnly: true, secure: production, sameSite: 'lax', maxAge: 4 * 60 * 60 * 1000, path: '/' },
}));
function tokenMatches(received, expected) { if (typeof received !== 'string' || typeof expected !== 'string') return false; const a=Buffer.from(received); const b=Buffer.from(expected); return a.length===b.length && timingSafeEqual(a,b); }
function csrfProtection(req,res,next) {
  req.csrfToken = () => { if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString('base64url'); return req.session.csrfToken; };
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
  if (!tokenMatches(req.get('X-CSRF-Token'), req.session?.csrfToken)) { const err = new Error('Invalid CSRF token'); err.code='EBADCSRFTOKEN'; return next(err); }
  return next();
}
app.get('/api/health', (_req, res) => res.status(200).json({ ok: true, service: 'distribution-desk-api' }));
app.use('/api', csrfProtection);
app.use('/api/auth', authRoutes);
app.use('/api/data', rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false, store: new PostgresRateLimitStore('data') }), dataRoutes);
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'EBADCSRFTOKEN') return res.status(403).json({ error: 'Security token expired. Refresh and try again.' });
  if (err.message === 'Origin not allowed') return res.status(403).json({ error: 'Request origin is not allowed' });
  if (err.name === 'ZodError') return res.status(400).json({ error: 'Invalid request data' });
  // Do not send stack traces, SQL errors, or internal messages to clients.
  console.error('Request failed:', { method: req.method, path: req.path, error: err.name, code: err.code || undefined });
  res.status(500).json({ error: 'Server error' });
});
export default app;
