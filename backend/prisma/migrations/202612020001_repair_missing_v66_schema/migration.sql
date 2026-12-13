ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "unitMode" TEXT NOT NULL DEFAULT 'BOTH';

CREATE TABLE IF NOT EXISTS "MonthClose" (
  "id" TEXT NOT NULL,
  "monthKey" TEXT NOT NULL,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'CLOSED',
  "snapshot" JSONB NOT NULL,
  "closedById" TEXT NOT NULL,
  "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reopenedById" TEXT,
  "reopenedAt" TIMESTAMP(3),
  "reopenReason" TEXT,
  CONSTRAINT "MonthClose_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MonthClose_monthKey_key" ON "MonthClose"("monthKey");
CREATE INDEX IF NOT EXISTS "MonthClose_status_periodStart_periodEnd_idx" ON "MonthClose"("status", "periodStart", "periodEnd");

CREATE TABLE IF NOT EXISTS "ReturnAdjustment" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "adjustmentType" TEXT NOT NULL,
  "adjustmentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "customerId" TEXT,
  "customerName" TEXT,
  "productId" TEXT,
  "productName" TEXT,
  "quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "unit" TEXT,
  "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "reason" TEXT NOT NULL,
  "notes" TEXT,
  "createdById" TEXT NOT NULL,
  "voidedAt" TIMESTAMP(3),
  "voidedById" TEXT,
  "voidReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReturnAdjustment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ReturnAdjustment_reference_key" ON "ReturnAdjustment"("reference");
CREATE INDEX IF NOT EXISTS "ReturnAdjustment_adjustmentDate_adjustmentType_idx" ON "ReturnAdjustment"("adjustmentDate", "adjustmentType");
CREATE INDEX IF NOT EXISTS "ReturnAdjustment_voidedAt_idx" ON "ReturnAdjustment"("voidedAt");
