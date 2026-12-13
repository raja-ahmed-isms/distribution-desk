# Upgrade an existing local V6.6 installation on Windows

This upgrade is designed for an existing local V6.6 database and administrator account, including the current `D:\Mern\desk2` project. It does not require a database reset or a new administrator.

## 1. Back up the existing database first

Open PowerShell. If `pg_dump` is available in PATH, run:

```powershell
pg_dump -h 127.0.0.1 -p 5432 -U distribution_app -Fc -d distribution_desk -f D:\Mern\distribution_desk_before_v66_rebuild.dump
```

Enter the PostgreSQL password when prompted. If Windows cannot find `pg_dump`, use pgAdmin: right-click `distribution_desk` → Backup → choose Custom format → save the backup outside the project folder.

## 2. Keep the old project and extract the new source separately

- Stop the old app with `Ctrl + C` in its terminal.
- Keep `D:\Mern\desk2` unchanged as a rollback copy.
- Extract this ZIP to `D:\Mern\desk2-updated`.

Do not extract over the old project.

## 3. Copy the existing environment files

```powershell
if (Test-Path D:\Mern\desk2\backend\.env) { Copy-Item D:\Mern\desk2\backend\.env D:\Mern\desk2-updated\backend\.env }
if (Test-Path D:\Mern\desk2\frontend\.env) { Copy-Item D:\Mern\desk2\frontend\.env D:\Mern\desk2-updated\frontend\.env }
```

This keeps the existing database connection, session key, MFA encryption key, OAuth configuration, and frontend API configuration.

## 4. Install and generate packages

```powershell
cd D:\Mern\desk2-updated
npm install
npm run db:generate
```

## 5. Apply the additive migration

```powershell
npm run db:migrate
```

This applies the pending additive migrations, including `202611290002_product_units_expense_receipts`. They add separate KG/CTN balances, prices, costs, low-stock thresholds, reversal metadata, and the product KG/CTN/BOTH selection. They do not delete existing transactions or users.

**Do not run `npm run seed`.** Your administrator already exists.

## 6. Start the rebuilt application

```powershell
npm run dev
```

Open `http://localhost:5173` and sign in with your existing administrator account and MFA.

## 7. Review the migrated product unit values

Open Products and check both KG and CTN columns. The migration uses historical stock movement units where available. If a product has no movement history, its previous stock is placed in its old base unit.

Existing products are treated as BOTH units to preserve prior behavior. The previous V6.6 schema stored only one purchase price and one sale price. The migration copies those values to the old base unit. It cannot infer the correct separate price/cost for the other unit. Enter the correct KG and CTN selling prices and costs for each product before making new sales.

## 8. Verify the key balances before real transactions

- Confirm the existing test product and customer remain present.
- Confirm the existing test invoice and payment remain present.
- Check the KG and CTN balances on Products and Stock Position.
- Check the customer and company ledgers.
- Create a small test receipt and invoice in each unit, then verify that only the selected unit balance changes.

If migration fails, stop. Do not drop tables or recreate the database. Keep the old project and backup, and share the full migration error.

## 9. Test the new settings and receipt features

- Open Settings and save the Dark theme. Change to Light and back to Dark to verify the saved preference.
- Enter the business name, address, phone, email, tax number, invoice heading, invoice prefix, and footer. Preview and print a test invoice.
- Add a test expense with a PNG/JPG/WebP bill image under 3 MB. Confirm the image can be opened from Expenses.
- Add three test products: KG only, CTN only, and both. Confirm Stock In and invoice unit choices match each product.
- Check existing products still allow their prior units.
