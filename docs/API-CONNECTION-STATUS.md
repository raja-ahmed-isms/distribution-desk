# V6.6 workflow/API status

## Implemented in this package
- Password login, Google OAuth authorization-code callback, mandatory TOTP enrollment/verification, one-time recovery codes, PostgreSQL-backed sessions, logout, account activation checks, and current-role checks on protected requests.
- Admin user creation, account activation/deactivation, and MFA reset for other users.
- Protected module reads for products, customers, stock-in entries, stock movements, invoices, payments, expenses, ledgers, targets, users, and settings.
- Create workflows for products, customers, stock entries, invoices with line items, payments and invoice allocations, expenses, targets, and settings.
- Transactional posting for invoice/stock movements and paired debit/credit ledger rows for supported opening balances, invoices, payments, expenses, and stock purchases.
- Alternate-unit conversion validation for KG/CTN and other configured unit pairs.
- Date- and dimension-filtered report summaries, filtered CSV exports, and a ledger reconciliation endpoint with unbalanced-reference reporting.
- Checked-in Prisma migration history that preserves the earlier V6.6 schema and legacy-storage table, then adds the hardened MFA fields and normalized stock-movement table.
- Five domain tests and five source-contract tests. `npm test` passes all 10 tests. Backend JavaScript files pass `node --check`.

## Not verified in this environment
- Dependencies could not be installed because `npm install` timed out. Therefore Vite production build and Prisma client generation/schema validation were not run.
- No PostgreSQL server or `psql` executable was available. Fresh migration, real CRUD transactions, database concurrency, ledger reconciliation against persisted transactions, and database session behavior have not been exercised.
- Google OAuth requires the user's Google Cloud client ID/secret and a configured callback URL. A live Google account sign-in was not performed.
- Browser-based end-to-end checks, full role matrix, external security scan, dependency audit, and backup/restore drill remain to be run on the target Windows machine.

## Accounting and deployment limits
- Estimated net on the summary screen is sales minus recorded expenses. It is not audited net profit and does not yet include full cost-of-goods-sold/inventory valuation, tax policy, returns, or bank reconciliation.
- Posted financial records do not have generic edit/delete endpoints. Proper reversal workflows and accounting review are required before enabling those actions.
- This is a hardened local development build, not a certified or production-ready accounting system.
