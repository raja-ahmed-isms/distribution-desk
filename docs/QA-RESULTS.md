# QA results: V6.6 HTML-parity rebuild

## Checks run in the build workspace

- Backend Node.js syntax checks: passed.
- Frontend JSX/TSX parser check using TypeScript compiler: passed.
- Backend unit and source-contract tests: 14 passed, 0 failed.
- Migration contract test: passed, including the additive separate KG/CTN and safe-reversal migration.
- ZIP integrity: verified after packaging.

## Not run in this environment

- Full `npm install`: timed out in this environment.
- Vite production build: not run because dependencies could not be installed.
- Prisma Client generation and `prisma validate`: not run because Prisma CLI dependencies were not installed.
- Live PostgreSQL migration, API transaction tests, and data-preservation check: not run here.
- Browser screenshot comparison against the original HTML: not run.
- Live Google OAuth/MFA acceptance tests: not run.
- Backup restoration, penetration test, and Windows end-to-end installation: not run.

## Functional scope added

- Separate KG/CTN product stock, prices, costs, and thresholds.
- Dashboard KPIs, sales chart, low-stock panel, recent invoices, and target progress.
- Analytics sales/collection chart, top products, expense heads, and profit bridge.
- Sixteen report definitions backed by current database records. Customer Return Register is backed by the ReturnAdjustment model and the Returns & Adjustments posting workflow. Live end-to-end verification is still required.
- Period filters and server-side query filters for the main transaction modules.
- Safe edit/archive/reversal workflows and running balances.
- Company settings for invoice numbering, currency, low-stock alerts, customer address display, and negative stock policy.

## Important

The backend tests are not proof of live database correctness. Apply the upgrade only after making a PostgreSQL backup, then verify existing records and unit balances using `docs/UPGRADE-EXISTING-V66.md`.

## Additional requested changes in this package

- Dark theme is the default. Administrators can select and save Dark or Light under Settings; the saved preference is applied to the workspace.
- Invoice header settings now include business name, address, phone, email, tax/registration number, invoice title, invoice number prefix, and footer text.
- Expense entries accept one PNG/JPG/WebP receipt image up to 3 MB. The image is stored in the expense record and can be opened from the expense register.
- Product creation asks whether the product is sold by KG only, CTN only, or both. Stock receipt and invoice unit choices are restricted to the product's selected units. Existing products default to BOTH to preserve compatibility.
- Dashboard and Analytics now include sales versus collections, expense breakdown, and profit composition visuals. Their main sales, collections, cost, expense, and product series use the active supported filters.
- Dashboard/Analytics filters were extended to customer, product, category, and payment method. Report search and summary figures now use the filtered result set for the supported report data.
- Added additive migration `202611290002_product_units_expense_receipts` for the product unit mode field. Expense images use the existing `receiptUrl` column, so no expense-table migration is required.

## Verification boundary

- Node.js backend syntax checks: passed.
- TypeScript JSX parser check: passed.
- Automated backend tests: 14 passed, 0 failed.
- Live PostgreSQL migration and API tests: not run.
- Vite production build: not run.
- Browser interaction and visual comparison: not run.
- Prisma CLI validation: not run.

Do not treat these static checks as production acceptance. Back up PostgreSQL, apply migrations, then test login, product unit restrictions, expense image upload, settings persistence, and all filtered reports in the actual browser.


## Functional Completion stability and branding follow-up

- Sidebar module state initialization corrected; admin navigation waits for module visibility settings before rendering.
- Returns & Adjustments page route corrected to `returns-adjustments`.
- Sidebar scroll and hover repaint behavior adjusted for reduced flicker and mobile use.
- Added administrator-configurable application/login name, login heading/subtitle, company logo, invoice logo visibility, invoice template, and invoice terms.
- Added a limited public login-branding endpoint; all other company settings remain behind authenticated routes.
- Added 5 focused source-contract tests. Total automated tests: 20 passed.
- No database migration was added; these settings use the existing AppSetting table.
- npm dependency installation timed out. Vite build, Prisma validation, and live PostgreSQL/browser tests remain unverified.


## Backup scripts added in the follow-up package

- `backend/scripts/backup-postgres.ps1` creates a timestamped custom-format PostgreSQL dump, checks it with `pg_restore --list` when available, and prunes backups older than the configured retention period.
- `backend/scripts/restore-postgres.ps1` requires an explicit `RESTORE` confirmation before running `pg_restore`. Restore must be tested against a separate recovery database before production use.

These scripts are manual PowerShell utilities. A Windows Task Scheduler job still needs to be configured by the operator; automatic scheduling is not silently enabled.
