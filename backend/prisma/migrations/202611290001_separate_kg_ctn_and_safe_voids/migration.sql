-- Additive migration: preserves all existing product, stock, invoice, payment,
-- expense, user, and ledger rows. The legacy base-unit columns remain in place.
ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "kgStock" DECIMAL(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "ctnStock" DECIMAL(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "kgPrice" DECIMAL(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "ctnPrice" DECIMAL(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "kgCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "ctnCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "minKg" DECIMAL(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "minCtn" DECIMAL(14,3) NOT NULL DEFAULT 0;

-- Rebuild separate unit balances from movement history where it exists.
-- Products without movement history retain their previous balance in their base unit.
WITH movement_totals AS (
  SELECT "productId",
    SUM(CASE WHEN "unit" = 'KG' THEN CASE WHEN "movementType" = 'OUT' THEN -"quantity" ELSE "quantity" END ELSE 0 END) AS kg,
    SUM(CASE WHEN "unit" = 'CTN' THEN CASE WHEN "movementType" = 'OUT' THEN -"quantity" ELSE "quantity" END ELSE 0 END) AS ctn,
    SUM(CASE WHEN "movementType" = 'OUT' THEN -"baseQuantity" ELSE "baseQuantity" END) AS base_total,
    COUNT(*) AS movement_count
  FROM "StockMovement"
  GROUP BY "productId"
)
UPDATE "Product" p SET
  "kgStock" = CASE WHEN mt.movement_count IS NOT NULL AND ABS(COALESCE(mt.base_total,0)-p."stockQuantity") <= 0.001 THEN GREATEST(COALESCE(mt.kg,0),0) WHEN p."baseUnit" = 'KG' THEN p."stockQuantity" ELSE 0 END,
  "ctnStock" = CASE WHEN mt.movement_count IS NOT NULL AND ABS(COALESCE(mt.base_total,0)-p."stockQuantity") <= 0.001 THEN GREATEST(COALESCE(mt.ctn,0),0) WHEN p."baseUnit" = 'CTN' THEN p."stockQuantity" ELSE 0 END,
  "kgPrice" = CASE WHEN p."baseUnit" = 'KG' THEN p."salePrice" ELSE 0 END,
  "ctnPrice" = CASE WHEN p."baseUnit" = 'CTN' THEN p."salePrice" ELSE 0 END,
  "kgCost" = CASE WHEN p."baseUnit" = 'KG' THEN p."purchasePrice" ELSE 0 END,
  "ctnCost" = CASE WHEN p."baseUnit" = 'CTN' THEN p."purchasePrice" ELSE 0 END,
  "minKg" = CASE WHEN p."baseUnit" = 'KG' THEN p."lowStockAt" ELSE 0 END,
  "minCtn" = CASE WHEN p."baseUnit" = 'CTN' THEN p."lowStockAt" ELSE 0 END
FROM (SELECT p2."id", mt.* FROM "Product" p2 LEFT JOIN movement_totals mt ON mt."productId" = p2."id") mt
WHERE p."id" = mt."id";

ALTER TABLE "Invoice"
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "voidedById" TEXT,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT;
ALTER TABLE "StockEntry"
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "voidedById" TEXT,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT;
ALTER TABLE "Payment"
  ADD COLUMN IF NOT EXISTS "partyName" TEXT,
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "voidedById" TEXT,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT;
ALTER TABLE "Expense"
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "voidedById" TEXT,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT;

CREATE INDEX IF NOT EXISTS "Invoice_voidedAt_idx" ON "Invoice"("voidedAt");
CREATE INDEX IF NOT EXISTS "StockEntry_voidedAt_idx" ON "StockEntry"("voidedAt");
CREATE INDEX IF NOT EXISTS "Payment_voidedAt_idx" ON "Payment"("voidedAt");
CREATE INDEX IF NOT EXISTS "Expense_voidedAt_idx" ON "Expense"("voidedAt");
