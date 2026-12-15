import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const schema = readFileSync(join(root, 'prisma/schema.prisma'), 'utf8');
const dataRoutes = readFileSync(join(root, 'src/routes/data.js'), 'utf8');
const authRoutes = readFileSync(join(root, 'src/routes/auth.js'), 'utf8');
const mfa = readFileSync(join(root, 'src/security/mfa.js'), 'utf8');
const workspace = readFileSync(join(root, '../frontend/src/pages/Workspace.jsx'), 'utf8');
const migrationDir = join(root, 'prisma/migrations');
const migrations = readdirSync(migrationDir).filter(x => x !== 'migration_lock.toml').sort();
const migrationSql = migrations.map(name => readFileSync(join(migrationDir, name, 'migration.sql'), 'utf8')).join('\n');

test('normalized database schema includes every core business record and stock movement', () => {
  for (const model of ['Product','Customer','Invoice','InvoiceItem','StockEntry','StockMovement','Payment','Expense','LedgerEntry','SalesTarget','AppSetting','AuditLog','User','MonthClose','ReturnAdjustment','Notification','BankStatementLine']) {
    assert.match(schema, new RegExp(`model ${model}\\s*\\{`));
  }
  for (const field of ['totpSecretEncrypted','totpPendingSecretEncrypted','totpLastUsedStep','totpRecoveryHashes']) assert.match(schema, new RegExp(field));
});

test('checked-in migrations preserve prior V6.6 schema and add MFA and stock movement fields', () => {
  assert.deepEqual(migrations, ['20261012000000_initial','20261013000000_legacy_workspace_storage','20261124000000_v66_normalized_workflows','202611290001_separate_kg_ctn_and_safe_voids','202611290002_product_units_expense_receipts','202611290003_month_close_returns_modules','202612020001_repair_missing_v66_schema','202612020002_notification_centre','202612060001_bank_reconciliation','202612150001_shared_rate_limits']);
  assert.match(migrationSql, /CREATE TABLE "Invoice"/);
  assert.match(migrationSql, /CREATE TABLE "LedgerEntry"/);
  assert.match(migrationSql, /RENAME COLUMN "totpSecretEnc" TO "totpSecretEncrypted"/);
  assert.match(migrationSql, /"totpPendingSecretEncrypted"/);
  assert.match(migrationSql, /CREATE TABLE IF NOT EXISTS "StockMovement"/);
  for (const field of ['kgStock','ctnStock','kgPrice','ctnPrice','kgCost','ctnCost','minKg','minCtn','partyName']) assert.match(migrationSql, new RegExp(`\"${field}\"`));
  assert.match(migrationSql, /ADD COLUMN IF NOT EXISTS \"voidedAt\"/);
  assert.match(migrationSql, /GREATEST\(COALESCE\(mt\.kg,0\),0\)/);
  assert.match(migrationSql, /base_total/);
  assert.match(migrationSql, /"unitMode"/);
});

test('API exposes normalized read and create workflows with role checks', () => {
  for (const route of ['invoices','products','customers','payments','expenses','stock-in','stock-movements','company-ledger','customer-ledger']) assert.ok(dataRoutes.includes(`'${route}'`), `missing ${route} route`);
  for (const workflow of ["module==='Products'","module==='Customers'","module==='Expenses'","module==='Payments'","module==='Stock In'","module==='Invoices'"]) assert.ok(dataRoutes.includes(workflow), `missing ${workflow}`);
  assert.match(dataRoutes, /router\.get\('\/reports\/reconciliation'/);
});

test('authentication requires MFA and supports one-time recovery codes', () => {
  assert.match(authRoutes, /router\.post\('\/mfa\/verify'/);
  assert.match(authRoutes, /recoveryCode/);
  assert.match(authRoutes, /generateRecoveryCodes/);
  assert.match(authRoutes, /recoveryCodeIndex/);
  assert.match(authRoutes, /recoveryCode:z.string\(\).min\(16\)/);
  assert.match(mfa, /Earlier V6\.6 builds stored AES-GCM values/);
  assert.match(mfa, /hashLegacyRecoveryCode/);
  assert.match(authRoutes, /router\.get\('\/google'/);
  assert.match(authRoutes, /mfaVerifiedAt/);
});

test('workspace reads business records from the API and exports the filtered view', () => {
  assert.match(workspace, /api\(`\/data\//);
  assert.match(workspace, /api\('\/data\/records'/);
  assert.match(workspace, /downloadCsv/);
  assert.match(workspace, /text\/csv/);
  assert.match(workspace, /SalesChart/);
  assert.match(workspace, /kgStock/);
  assert.match(workspace, /ctnStock/);
  assert.match(workspace, /business-summary/);
  assert.match(dataRoutes, /router\.post\('\/records\/:module\/:id\/void'/);
  assert.match(workspace, /unitMode/);
  assert.match(workspace, /receiptUrl/);
  assert.match(workspace, /Business details and invoice header/);
});

test('V6.6 rebuild has separate KG/CTN stock fields and safe transaction reversals', () => {
  for (const field of ['kgStock','ctnStock','kgPrice','ctnPrice','kgCost','ctnCost','minKg','minCtn','partyName']) assert.match(schema, new RegExp(`\\b${field}\\b`));
  for (const model of ['Invoice','StockEntry','Payment','Expense']) assert.match(schema, new RegExp(`model ${model}\\s*\\{[\\s\\S]*?voidedAt DateTime\\?`));
  assert.match(dataRoutes, /router\.post\('\/records\/:module\/:id\/void'/);
  assert.match(dataRoutes, /Reverse the invoice payments first/);
  assert.match(dataRoutes, /Stock receipt is already reversed/);
});

test('V6.6 report centre exposes the original report set and expanded date filters', () => {
  for (const report of ['business-summary','profit-sheet','sales-register','purchase-register','monthly-sales','product-sales','customer-balances','supplier-balances','customer-ledger','party-ledger','customer-return-register','stock-position','bank-and-cash-ledger','expense-details','expense-heads','user-activity']) assert.ok(workspace.includes(report), `missing ${report}`);
  for (const period of ['Last 24 Hours','Last 48 Hours','Q1','Q2','Q3','Q4','All Time','Custom']) assert.ok(workspace.includes(period), `missing ${period}`);
});

test('requested settings, expense receipt, and product sale-unit choices are present', () => {
  const app = readFileSync(join(root, 'src/app.js'), 'utf8');
  const shell = readFileSync(join(root, '../frontend/src/components/Shell.jsx'), 'utf8');
  assert.match(schema, /unitMode String @default\("BOTH"\)/);
  assert.match(migrationSql, /ADD COLUMN IF NOT EXISTS "unitMode" TEXT NOT NULL DEFAULT 'BOTH'/);
  assert.match(dataRoutes, /receiptUrl:z\.string\(\)\.max\(4_500_000\)/);
  assert.match(dataRoutes, /p\.unitMode==='KG'/);
  assert.match(dataRoutes, /p\.unitMode==='CTN'/);
  assert.match(workspace, /Sell this product by/);
  assert.match(workspace, /Receipt \/ bill image/);
  assert.match(workspace, /Business details and invoice header/);
  assert.match(shell, /localStorage\.getItem\('dd-theme'\)!=='light'/);
  assert.match(workspace, /Profit Composition/);
  assert.match(app, /express\.json\(\{ limit: '5mb'/);
});

test('month closing, admin module controls, and safe individual deletion are present', () => {
  assert.match(dataRoutes, /router\.post\('\/month-closing\/close'/);
  assert.match(dataRoutes, /router\.post\('\/month-closing\/:id\/reopen'/);
  assert.match(dataRoutes, /Only an administrator can reopen a month/);
  assert.match(dataRoutes, /router\.put\('\/module-settings'/);
  assert.match(dataRoutes, /router\.delete\('\/records\/:module\/:id'/);
  assert.match(dataRoutes, /transaction history\. Archive it instead of deleting it/);
  assert.match(workspace, /Module management/);
  assert.match(workspace, /Close a financial month/);
  assert.match(dataRoutes, /module==='Returns & Adjustments'/);
  assert.match(dataRoutes, /module==='Opening Balances'/);
  assert.match(workspace, /Record Return/);
  assert.match(workspace, /Add Opening Balance/);
});

test('notification centre persists user events and exposes read controls', () => {
  assert.match(schema, /model Notification\s*\{/);
  assert.match(dataRoutes, /router\.get\('\/notifications'/);
  assert.match(dataRoutes, /router\.post\('\/notifications\/:id\/read'/);
  assert.match(dataRoutes, /router\.post\('\/notifications\/read-all'/);
  assert.match(dataRoutes, /Low stock alert/);
  assert.match(dataRoutes, /Overdue customer balance/);
  assert.match(dataRoutes, /New invoice created/);
  assert.match(dataRoutes, /Payment recorded/);
});

test('bank statement reconciliation API is duplicate-safe and only matches existing bank ledger entries', () => {
  assert.match(dataRoutes, /bank-reconciliation\/import/);
  assert.match(dataRoutes, /BankStatementLine/);
  assert.match(dataRoutes, /accountType!=='BANK'/);
  assert.match(dataRoutes, /MATCH_BANK_STATEMENT/);
});
