import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import speakeasy from 'speakeasy';
function encryptionKey() {
  const value = process.env.MFA_ENCRYPTION_KEY || '';
  let key; try { key = /^[a-f0-9]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64'); } catch { key = Buffer.alloc(0); }
  if (key.length !== 32) throw new Error('MFA_ENCRYPTION_KEY must encode exactly 32 random bytes as hex or base64');
  return key;
}
export function encryptSecret(secret) {
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.');
}
export function decryptSecret(value) {
  const stored = String(value || '');
  // Earlier V6.6 builds stored AES-GCM values as hex segments separated by colons.
  const legacy = stored.includes(':');
  const parts = stored.split(legacy ? ':' : '.');
  const [iv, tag, data] = parts;
  if (!iv || !tag || !data || parts.length !== 3) throw new Error('Stored MFA secret is invalid');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv ? Buffer.from(iv, legacy ? 'hex' : 'base64url') : Buffer.alloc(0));
  decipher.setAuthTag(Buffer.from(tag, legacy ? 'hex' : 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, legacy ? 'hex' : 'base64url')), decipher.final()]).toString('utf8');
}
export function createTotpSecret(email) { return speakeasy.generateSecret({ name: `Distribution Desk (${email})`, issuer: 'Distribution Desk', length: 20 }); }
export function verifyTotp(secret, token) { if(typeof token!=='string'||!/^\d{6}$/.test(token))return null;const result=speakeasy.totp.verifyDelta({secret,encoding:'base32',token,window:1});return result==null?null:Math.floor(Date.now()/30000)+result.delta; }

// Recovery codes are generated once, displayed once, and stored only as keyed hashes.
export function generateRecoveryCodes() {
  return Array.from({ length: 8 }, () => {
    const raw = randomBytes(10).toString('hex').toUpperCase();
    return raw.match(/.{1,5}/g).join('-');
  });
}
export function hashRecoveryCode(code) {
  const normalized = String(code || '').toUpperCase().replace(/-/g, '');
  if (!/^[A-F0-9]{20}$/.test(normalized)) return null;
  return createHmac('sha256', encryptionKey()).update(normalized).digest('hex');
}
function hashLegacyRecoveryCode(code) {
  const normalized = String(code || '').toUpperCase().replace(/-/g, '');
  if (!/^[A-F0-9]{16}$/.test(normalized)) return null;
  // Compatibility with the earlier V6.6 SHA-256(key || code) recovery-code format.
  return createHash('sha256').update(encryptionKey()).update(normalized).digest('hex');
}
export function recoveryCodeIndex(hashes, code) {
  if (!Array.isArray(hashes)) return -1;
  const candidates = [hashRecoveryCode(code), hashLegacyRecoveryCode(code)].filter(Boolean).map(value => Buffer.from(value, 'hex'));
  if (!candidates.length) return -1;
  return hashes.findIndex(value => {
    if (typeof value !== 'string' || !/^[a-f0-9]{64}$/i.test(value)) return false;
    const stored = Buffer.from(value, 'hex');
    return candidates.some(candidate => stored.length === candidate.length && timingSafeEqual(stored, candidate));
  });
}
