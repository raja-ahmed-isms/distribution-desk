# Requested V6.6 changes

## Appearance
- Dark theme is the default when no preference has been saved.
- Administrators can select Dark or Light in Settings and save the preference to PostgreSQL.

## Invoice header and business details
The Settings page supports business name, address, phone, email, tax/registration number, invoice heading, invoice prefix, footer text, currency, customer-address display, and low-stock alerts. Invoice preview and print use these saved details.

## Expense receipts
Expense creation and editing accept a PNG, JPG, or WebP image up to 3 MB. The image is stored as a data URI in the existing `Expense.receiptUrl` column and can be opened from the expense register. The API JSON limit is 5 MB to accommodate the encoded image.

## Product sale units
Product creation requires one of three choices: KG only, CTN only, or both. Only matching stock, price, cost, and low-stock fields are displayed. Stock receipt and invoice APIs reject units outside the product's selected mode. Existing products receive `unitMode = BOTH` through a non-destructive migration.

## Charts and filters
Dashboard and Analytics display sales trend, sales versus collections, expense breakdown, top products, profit bridge, and profit composition. Customer, product, category, method, and date selections are passed to the server for the compatible metrics and chart series. Report search is applied before report totals are calculated.

## Migration
New migration: `202611290002_product_units_expense_receipts`. It adds only the `Product.unitMode` column. Expense receipt storage reuses the existing nullable `receiptUrl` column. No existing records are deleted.

## Verification limitations
14 automated tests, backend syntax checks, and frontend JSX parsing passed in the build workspace. Live PostgreSQL migration, Prisma validation, Vite production build, browser interaction tests, and visual comparison against the reference HTML have not been run. Back up the database before applying migrations and test all workflows before production use.
