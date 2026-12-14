import { createHash } from 'node:crypto';
import { prisma } from '../db.js';

// Shared PostgreSQL store for express-rate-limit. Client identifiers are hashed
// before storage so raw IP addresses are not written to the rate-limit table.
export default class PostgresRateLimitStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.windowMs = 60_000;
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  storageKey(key) {
    return createHash('sha256').update(`${this.prefix}:${key}`).digest('hex');
  }

  async increment(key) {
    const storageKey = this.storageKey(key);
    const nextReset = new Date(Date.now() + this.windowMs);
    const rows = await prisma.$queryRaw`
      WITH expired AS (
        DELETE FROM "RateLimitEntry"
        WHERE "resetAt" < NOW() - INTERVAL '1 day'
        RETURNING 1
      )
      INSERT INTO "RateLimitEntry" ("key", "hits", "resetAt")
      VALUES (${storageKey}, 1, ${nextReset})
      ON CONFLICT ("key") DO UPDATE SET
        "hits" = CASE
          WHEN "RateLimitEntry"."resetAt" <= NOW() THEN 1
          ELSE "RateLimitEntry"."hits" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitEntry"."resetAt" <= NOW() THEN EXCLUDED."resetAt"
          ELSE "RateLimitEntry"."resetAt"
        END
      RETURNING "hits", "resetAt"
    `;
    const row = rows[0];
    return { totalHits: Number(row.hits), resetTime: new Date(row.resetAt) };
  }

  async decrement(key) {
    await prisma.$executeRaw`
      UPDATE "RateLimitEntry"
      SET "hits" = GREATEST("hits" - 1, 0)
      WHERE "key" = ${this.storageKey(key)}
    `;
  }

  async resetKey(key) {
    await prisma.$executeRaw`
      DELETE FROM "RateLimitEntry" WHERE "key" = ${this.storageKey(key)}
    `;
  }
}
