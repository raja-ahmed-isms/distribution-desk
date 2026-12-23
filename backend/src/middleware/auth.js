import { prisma } from '../db.js';

const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000;
export async function requireAuth(req, res, next) {
  try {
    const sessionUser = req.session?.user;
    const authenticatedAt = req.session?.authenticatedAt;
    if (!sessionUser?.id || !['ADMIN', 'MANAGER', 'STAFF'].includes(sessionUser.role) || !authenticatedAt || Date.now() - authenticatedAt > MAX_SESSION_AGE_MS) {
      if (req.session) req.session.destroy(() => {});
      return res.status(401).json({ error: 'Session expired. Sign in again.' });
    }
    const user = await prisma.user.findUnique({ where: { id: sessionUser.id }, select: { id: true, name: true, email: true, role: true, isActive: true, totpEnabled: true, mustChangePassword: true } });
    if (!user?.isActive || !user.totpEnabled || !req.session.mfaVerifiedAt) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: 'Session is no longer valid' });
    }
    if (user.mustChangePassword && req.path !== '/me') return res.status(403).json({ error: 'Change your temporary password before continuing', code: 'PASSWORD_CHANGE_REQUIRED' });
    // Check role and account state against the database on each protected request.
    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    next();
  } catch (err) { next(err); }
}
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session?.user?.id) return res.status(401).json({ error: 'Sign in required' });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: 'You do not have permission to do this' });
    next();
  };
}
export async function audit(prismaClient, req, action, entity, entityId = null, details = null) {
  try {
    await prismaClient.auditLog.create({ data: {
      userId: req.session?.user?.id || null, action, entity, entityId,
      details: details || undefined,
      ipAddress: req.ip,
    } });
  } catch (err) { console.error('Audit log failed:', err.message); }
}
