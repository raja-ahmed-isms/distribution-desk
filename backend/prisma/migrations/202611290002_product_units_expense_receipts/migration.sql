-- Add product sale-unit selection and retain expense receipt image data.
-- Additive only: existing product and expense records remain unchanged.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unitMode" TEXT NOT NULL DEFAULT 'BOTH';
