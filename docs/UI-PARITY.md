# Distribution Desk V6.6 UI and workflow parity

The React workspace has been rebuilt against `Distribution-Desk-V5.9-reference.html` while keeping PostgreSQL as the only business data store. The HTML is used as a visual and feature reference; it is not embedded because its legacy transaction logic writes to browser localStorage and would bypass the V6.6 API, authentication, and role checks.

## Restored screens and functions

- Dashboard: Net Sales, Receivables, Bank Balance, Stock Value, sales chart, low-stock panel, recent invoices, and target progress.
- Analytics: Sales Trend, Sales vs Collections, Top Products, Expense Heads, Profit Bridge, and collection/bank/cash position.
- Reports: all 16 report selectors, backed by saved database records where a source model exists, with date filtering and CSV export.
- Products: independent KG and CTN stock, cost, selling price, and low-stock thresholds.
- Stock Position: opening, received, sold, and current KG and CTN quantities.
- Customers: opening and calculated outstanding balances.
- Ledgers: debit/credit entries and running balances.
- Bank & Cash: ledger entries, running balances, and account summaries.
- Filters: 24/48 hours, today/yesterday, this/last week, this/last month, Q1-Q4, this/last year, all time, custom dates, search, and module-specific filters.
- CRUD safety: edit/archive master records, edit targets and expenses, and reverse posted invoices, payments, expenses, and stock receipts with a reason. Posted financial rows are not hard-deleted.
- Invoice preview/print, sequential invoice numbering, user activation/MFA reset, and company settings.

## Known gaps

- Customer Return Register has no transaction source because the V6.6 database does not yet have a customer-return model or entry workflow.
- Logo upload, salesperson assignment, automated database backups, tax handling, and bank statement reconciliation are not included.
- Exact browser screenshot comparison and full Vite production build have not been run in this preparation environment.

## Verification

13 backend tests pass. Backend syntax checks and TypeScript's JSX parser checks pass. Full npm installation timed out, so Prisma generation/validation, the Vite production build, live database migration, and browser acceptance remain to be run on Windows.
