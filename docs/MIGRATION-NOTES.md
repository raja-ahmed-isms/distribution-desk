# V6.6 migration and workflow notes

## Preserved existing systems
- Existing React/Vite/Express/PostgreSQL/Prisma structure and current authentication/session/MFA implementation are retained.
- Existing users, sessions, customer records, invoices, payments, expenses, stock entries, ledger rows, and prior migrations are not dropped.
- The original V5.9 HTML is retained as a reference only.

## Additive migration 202611290001_separate_kg_ctn_and_safe_voids
- Adds independent `kgStock` and `ctnStock` balances.
- Adds `kgPrice`, `ctnPrice`, `kgCost`, `ctnCost`, `minKg`, and `minCtn`.
- Reconstructs separate stock balances from historical StockMovement rows only when their signed base-quantity total agrees with the legacy stock quantity. If movement history is absent or inconsistent, preserves the legacy stock quantity in the existing base unit.
- Copies the legacy sale/purchase price and threshold into the existing base unit. The other unit's price/cost must be reviewed and entered manually because the old schema stored only one price/cost.
- Adds a payee/supplier name to payments and reversal metadata to invoices, stock receipts, payments, and expenses.
- Does not reset or recreate authentication records.

## Posting rules
- KG and CTN balances are checked and changed independently.
- Invoice posting records receivables/sales and COGS/inventory entries in one database transaction.
- Stock receipts debit inventory and credit supplier payable.
- Payments and expenses create paired ledger entries.
- Posted transactions are reversed by reasoned compensating entries; originals remain in the database.
- Products and customers are archived/restored rather than hard-deleted.

## Known gaps
- Customer Return Register has no transaction model or return-entry workflow yet.
- Logo upload, salesperson assignment, automated backups, taxes, and bank statement reconciliation are not included.
- See `UPGRADE-EXISTING-V66.md` before applying the migration to an existing local database.
