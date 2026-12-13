-- V6.6 normalized workflow and authentication hardening.
-- This migration preserves the earlier V6.6 PostgreSQL schema and its data.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'User' AND column_name = 'totpSecretEnc')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'User' AND column_name = 'totpSecretEncrypted') THEN
    ALTER TABLE "User" RENAME COLUMN "totpSecretEnc" TO "totpSecretEncrypted";
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'User' AND column_name = 'totpPendingSecretEncrypted') THEN
    ALTER TABLE "User" ADD COLUMN "totpPendingSecretEncrypted" TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'User' AND column_name = 'totpLastUsedStep') THEN
    ALTER TABLE "User" ADD COLUMN "totpLastUsedStep" BIGINT;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "StockMovement" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "Product"("id"),
  "movementType" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "baseQuantity" DECIMAL(14,3) NOT NULL,
  "unit" TEXT NOT NULL,
  "unitCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "notes" TEXT,
  "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "StockMovement_productId_movementDate_idx" ON "StockMovement"("productId","movementDate");
CREATE INDEX IF NOT EXISTS "StockMovement_reference_idx" ON "StockMovement"("reference");
