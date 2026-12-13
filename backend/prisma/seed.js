import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
try {
  if (process.env.ALLOW_ADMIN_SEED !== 'true') throw new Error('Admin seeding is disabled. Set ALLOW_ADMIN_SEED=true only for a controlled first-time setup, then remove it.');
  if (process.env.NODE_ENV === 'production') throw new Error('Do not run the seed script in production. Use the protected one-time bootstrap procedure.');
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email || !password || password.length < 14) throw new Error('Set a valid BOOTSTRAP_ADMIN_EMAIL and unique 14+ character BOOTSTRAP_ADMIN_PASSWORD in a private .env file.');
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new Error('That administrator already exists; no changes were made.');
  await prisma.user.create({ data: { name: process.env.BOOTSTRAP_ADMIN_NAME || 'Administrator', email, passwordHash: await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 }), role: 'ADMIN' } });
  console.log('Administrator created. Remove setup secrets and rotate any temporary credentials.');
} finally { await prisma.$disconnect(); }
