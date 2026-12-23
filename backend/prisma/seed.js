import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';
import { randomBytes, timingSafeEqual } from 'node:crypto';

const prisma = new PrismaClient();
const passwordOptions = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };
const token = process.env.BOOTSTRAP_ADMIN_SETUP_TOKEN || '';

try {
  if (process.env.ALLOW_ADMIN_SEED !== 'true') throw new Error('One-time administrator seed is disabled. Set ALLOW_ADMIN_SEED=true only for this controlled run.');
  if (Buffer.byteLength(token) < 32) throw new Error('BOOTSTRAP_ADMIN_SETUP_TOKEN must be at least 32 bytes.');
  const confirm = process.env.CONFIRM_ADMIN_SEED_TOKEN || '';
  const a = Buffer.from(token); const b = Buffer.from(confirm);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error('Seed confirmation token does not match.');
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Administrator';
  if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !password || password.length < 14 || password.length > 128) throw new Error('Set a valid admin email and a unique temporary password of 14 to 128 characters.');
  const passwordHash = await argon2.hash(password, passwordOptions);
  await prisma.$transaction(async tx => {
    await tx.$queryRaw\`WITH lock_result AS MATERIALIZED (SELECT pg_advisory_xact_lock(684201268)) SELECT 1::int AS locked FROM lock_result\`;
    const used = await tx.bootstrapState.findUnique({ where: { id: 'initial-admin' } });
    const users = await tx.user.count();
    if (used || users > 0) throw new Error('Initial administrator seed has already been consumed. No changes were made.');
    const user = await tx.user.create({ data: { name, email, passwordHash, role: 'ADMIN', mustChangePassword: true } });
    await tx.bootstrapState.create({ data: { id: 'initial-admin', userId: user.id } });
  }, { maxWait: 10000, timeout: 20000 });
  console.log('Initial administrator created. Sign in, complete MFA, and change the temporary password.');
} finally { await prisma.$disconnect(); }
