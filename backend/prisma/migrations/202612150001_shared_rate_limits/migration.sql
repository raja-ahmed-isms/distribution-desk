CREATE TABLE IF NOT EXISTS "RateLimitEntry" (
  "key" TEXT PRIMARY KEY,
  "hits" INTEGER NOT NULL CHECK ("hits" >= 0),
  "resetAt" TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS "RateLimitEntry_resetAt_idx"
  ON "RateLimitEntry" ("resetAt");
