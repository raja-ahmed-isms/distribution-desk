import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');

test('serverless rate limiters use a shared PostgreSQL store, not per-instance memory', () => {
  const app = readFileSync(join(root, 'src/app.js'), 'utf8');
  const auth = readFileSync(join(root, 'src/routes/auth.js'), 'utf8');
  const store = readFileSync(join(root, 'src/security/postgres-rate-limit-store.js'), 'utf8');
  assert.match(app, /PostgresRateLimitStore/);
  assert.match(auth, /PostgresRateLimitStore/);
  assert.match(store, /INSERT INTO "RateLimitEntry"/);
  assert.match(store, /ON CONFLICT/);
  assert.match(store, /createHash\('sha256'\)/);
  assert.match(store, /async resetKey/);
  assert.match(store, /async decrement/);
});

test('shared rate limit storage has an indexed expiry timestamp', () => {
  const migration = readFileSync(join(root, 'prisma/migrations/202612150001_shared_rate_limits/migration.sql'), 'utf8');
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "RateLimitEntry"/);
  assert.match(migration, /"key" TEXT PRIMARY KEY/);
  assert.match(migration, /"resetAt" TIMESTAMPTZ NOT NULL/);
  assert.match(migration, /RateLimitEntry_resetAt_idx/);
});

test('rate limit store prunes old rows without changing active windows', () => {
  const store = readFileSync(join(root, 'src/security/postgres-rate-limit-store.js'), 'utf8');
  assert.match(store, /WITH expired AS/);
  assert.match(store, /"resetAt" < NOW\(\) - INTERVAL '1 day'/);
  assert.match(store, /RETURNING 1/);
  assert.match(store, /ON CONFLICT \("key"\) DO UPDATE/);
  assert.match(store, /"resetAt" <= NOW\(\)/);
});
