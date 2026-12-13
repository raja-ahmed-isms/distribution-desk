# V6.6 Functional Completion Update

## Included in this update

- Added the Month Closing screen with monthly snapshot, ledger debit/credit balance check, and administrator-only reopening with a required reason and audit event.
- Closed periods block new invoices, stock receipts, payments, expenses, returns, and opening-balance postings. Reversals of invoices, payments, expenses, stock receipts, and returns are also blocked while their period is closed.
- Added administrator Module Management in Settings. Modules can be hidden/disabled and their data API routes are blocked. Settings itself is kept enabled so an administrator cannot lock themselves out of module controls.
- Added a customer return workflow that restores the selected KG/CTN stock, records a customer credit, posts ledger entries, and supports reasoned reversal.
- Added Opening Balances entry for Bank, Cash, Customer Receivable, and Supplier Payable with balanced contra entries. Customer opening balances also update the customer's starting balance.
- Added individual archive/restore for Products and Customers. Administrators can permanently delete those master records only if there is no invoice, payment, stock, movement, or return history. Posted financial and stock records cannot be hard-deleted.

## Database update

Migration `202611290003_month_close_returns_modules` adds the MonthClose and ReturnAdjustment tables. It is additive and does not delete existing business records.

## Verification

- 15 automated tests passed.
- Backend JavaScript syntax checks passed.
- Frontend JSX TypeScript parser checks passed.
- Prisma validation did not complete in this environment because the package invocation timed out.
- Vite production build, live PostgreSQL migration, real login, browser interaction tests, and backup/restore tests have not been run.

Do not treat this package as production-certified until those live checks pass against a backup copy of the user's database.
