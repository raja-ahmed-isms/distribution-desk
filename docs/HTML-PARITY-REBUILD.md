# Distribution Desk V6.6 HTML-parity rebuild

## Decisions applied

- Stock is tracked as two independent physical balances: KG and CTN.
- KG and CTN have separate selling prices, purchase costs, and low-stock thresholds.
- Posted financial transactions are not hard-deleted. Invoice, payment, expense, and stock receipt corrections use reasoned reversal records and opposite ledger entries.
- Products and customers can be edited and archived/restored. Sales targets can be edited.
- Existing React, Express, PostgreSQL, Prisma, session authentication, MFA, recovery codes, and role checks are retained.

## Rebuilt interface

The React workspace now includes:

- Dashboard KPIs for net sales, receivables, bank balance, and stock value.
- Sales overview chart, low-stock panel, recent invoices, and monthly target progress.
- Analytics for sales trend, sales vs collections, top products, expense heads, and a profit bridge.
- A 16-entry report selector with CSV output from report rows.
- Shared period controls: last 24/48 hours, today, yesterday, this/last week, this/last month, Q1-Q4, this/last year, all time, and custom dates.
- Separate KG and CTN product stock, cost, selling price, and threshold columns.
- Stock position reports with opening, received, sold, and current quantities for both units.
- Customer balances and running balances for customer, company, and bank/cash ledgers.
- Product/customer edit and archive actions, target editing, expense editing, user activation/MFA reset, invoice preview/print, and reasoned reversals for posted invoices, payments, expenses, and stock receipts.
- Settings for company name, currency, invoice numbering, low-stock alerts, customer address on invoices, and the negative-stock policy.

## Data and accounting rules

- Existing `stockQuantity`, `baseUnit`, `alternateUnit`, and `unitConversion` fields remain for compatibility.
- `kgStock` and `ctnStock` are now the authoritative physical balances for KG and CTN workflows.
- Invoice validation checks the balance for the exact unit on each line.
- Stock receipt and invoice posting update the corresponding KG/CTN balance and create stock movements in the same database transaction.
- Invoice posting records sales/receivables and cost-of-goods-sold/inventory entries.
- Reversals preserve the original record, add a reversal timestamp/reason, restore or remove the relevant stock, and post opposite ledger entries.
- Negative stock is blocked by default. An administrator can explicitly enable it in Settings.
- Product/customer removal is archival, not hard deletion.

## Report coverage and known limits

The report selector includes Business Summary, Profit Sheet, Sales Register, Purchase Register, Monthly Sales, Product Sales, Customer Balances, Supplier Balances, Customer Ledger, Party Ledger, Customer Return Register, Stock Position, Bank & Cash Ledger, Expense Details, Expense Heads, and User Activity.

Supplier balances are calculated from supplier-payable ledger entries created by stock receipts and named outgoing payments. Purchase Register is based on Stock In records. The Payments form accepts a payee/supplier name for outgoing payments.

**Customer Return Register currently has no transaction source.** The existing V6.6 schema does not contain a customer-return model or return-entry workflow, so this report intentionally displays no rows rather than inventing return data. A separate return/credit-note workflow is still required to complete that feature.

The current invoice preview uses the company name and customer address settings. Logo upload, salesperson assignment, and automated database backups are not included in this rebuild.

## Upgrade safety

The new migration `202611290001_separate_kg_ctn_and_safe_voids` is additive. It adds KG/CTN fields and reversal metadata without dropping existing tables or replacing authentication records.

For products with stock movement history, the migration reconstructs KG and CTN balances by summing movements by their recorded unit. If a product has no movement history, its legacy stock quantity is assigned to its existing base unit.

The previous single product price/cost cannot safely determine two different unit prices. The migration copies the old price and cost into the product's existing base unit and leaves the other unit at zero. Review and enter the correct second-unit price and cost on the Products page after upgrading.

Do not run `npm run seed` when upgrading an existing database. Keep the current `.env` files and database. Follow `UPGRADE-EXISTING-V66.md`.
