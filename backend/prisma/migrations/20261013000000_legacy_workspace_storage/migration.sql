CREATE TABLE "LegacyStorageEntry" (
  "key" TEXT PRIMARY KEY,
  "value" TEXT NOT NULL,
  "updatedById" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "LegacyStorageEntry_updatedAt_idx" ON "LegacyStorageEntry"("updatedAt");
