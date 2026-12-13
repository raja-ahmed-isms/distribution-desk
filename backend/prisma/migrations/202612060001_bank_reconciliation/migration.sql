CREATE TABLE IF NOT EXISTS "BankStatementLine" (
  "id" TEXT NOT NULL,
  "statementDate" TIMESTAMP(3) NOT NULL,
  "description" TEXT NOT NULL,
  "reference" TEXT,
  "moneyIn" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "moneyOut" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "externalKey" TEXT NOT NULL,
  "matchedLedgerEntryId" TEXT,
  "matchedAt" TIMESTAMP(3),
  "matchedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BankStatementLine_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BankStatementLine_externalKey_key" ON "BankStatementLine"("externalKey");
CREATE INDEX IF NOT EXISTS "BankStatementLine_statementDate_idx" ON "BankStatementLine"("statementDate");
CREATE INDEX IF NOT EXISTS "BankStatementLine_matchedAt_idx" ON "BankStatementLine"("matchedAt");

CREATE UNIQUE INDEX IF NOT EXISTS "BankStatementLine_matchedLedgerEntryId_key" ON "BankStatementLine"("matchedLedgerEntryId");
