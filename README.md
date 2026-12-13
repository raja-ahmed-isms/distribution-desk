# Distribution Desk V6.6 (Clean Source Build)

React + Vite frontend, Express API, Prisma ORM, and PostgreSQL database.

This is a clean source-code package. It contains no `node_modules`, generated build output, `.env` secrets, Windows installer, or automatic setup scripts. Install dependencies and configure the database yourself using the commands below.

## Requirements

- Node.js 22 LTS recommended
- npm (included with Node.js)
- PostgreSQL 16 or newer, running locally

## Choose the correct setup path

- **Existing V6.6 database and administrator:** do not create a new database and do not run the seed script. Follow `docs/UPGRADE-EXISTING-V66.md`.
- **Brand-new database:** follow the fresh-install steps below.

## 1. Install npm packages

Open PowerShell in this project folder. Install all workspace dependencies from the root:

```powershell
npm install
```

This installs the root development tool and all dependencies declared by the `backend` and `frontend` workspaces. You do not need to install React, Vite, Express, Prisma, or other packages globally.

## 2. Create the local PostgreSQL database

In pgAdmin, connect as a PostgreSQL administrator and open Query Tool. Run the SQL in `CREATE-LOCAL-DATABASE.sql` after replacing its placeholder password with your own strong password.

The SQL creates:

- Role: `distribution_app`
- Database: `distribution_desk`

Use a password with letters and numbers for the simplest connection string. If you use reserved URL characters, URL-encode them in `DATABASE_URL`.

## 3. Configure the backend environment

Copy the example file:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Open `backend/.env` and set at least these values:

```env
NODE_ENV=development
PORT=4000
BIND_HOST=127.0.0.1
FRONTEND_ORIGIN=http://localhost:5173
APP_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://distribution_app:YOUR_DB_PASSWORD@127.0.0.1:5432/distribution_desk?schema=public
SESSION_SECRET=PASTE_A_RANDOM_SECRET_HERE
MFA_ENCRYPTION_KEY=PASTE_64_HEX_CHARACTERS_HERE
ALLOW_ADMIN_SEED=true
BOOTSTRAP_ADMIN_NAME=Administrator
BOOTSTRAP_ADMIN_EMAIL=admin@example.com
BOOTSTRAP_ADMIN_PASSWORD=USE_A_UNIQUE_PASSWORD_AT_LEAST_14_CHARACTERS
```

Generate the two secrets in PowerShell from the project root:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the first output for `SESSION_SECRET` and the second output for `MFA_ENCRYPTION_KEY`. Keep `backend/.env` private. Do not commit it or share it. Keep the MFA key backed up; changing it can make previously encrypted authenticator secrets unreadable.

## 4. Configure the frontend

```powershell
Copy-Item .\frontend\.env.example .\frontend\.env
```

The example sets `VITE_API_URL=/api`, which is correct for the local Vite proxy.

## 5. Generate Prisma client and apply migrations

Run these commands from the project root:

```powershell
npm run db:generate
npm run db:migrate
```

If migration fails, check that PostgreSQL is running and that `DATABASE_URL` is correct before retrying.

## 6. Create the first administrator

Run:

```powershell
npm run seed
```

The seed script creates the administrator using the values in `backend/.env`. After it succeeds, edit `backend/.env` and change:

```env
ALLOW_ADMIN_SEED=false
BOOTSTRAP_ADMIN_PASSWORD=
```

Do not leave administrator seeding enabled.

## 7. Start the app

From the project root:

```powershell
npm run dev
```

This starts the API and frontend together. Open:

`http://localhost:5173`

Sign in with the administrator email and password configured above. Enroll an authenticator app when prompted and save the one-time recovery codes somewhere safe.

Stop both development servers with `Ctrl+C` in the terminal.

## Useful commands

```powershell
npm test
npm run build
npm run db:generate
npm run db:migrate
```

## Project structure

- `frontend/`: React, Vite, Tailwind UI
- `backend/`: Express API, authentication, MFA, Prisma data access
- `backend/prisma/`: Prisma schema and checked-in PostgreSQL migrations
- `docs/`: architecture, security, migration, UI parity, and QA notes

## Important status and limitations

This is a development build, not a certified or production-ready accounting system. The backend's 13 automated tests passed in the preparation environment. Backend JavaScript syntax checks and frontend JSX parser checks passed. A full npm install timed out in the preparation environment, so the Vite production build, Prisma client generation/validation, live PostgreSQL migration, browser end-to-end test, full dependency audit, penetration test, backup/restore drill, and live Google OAuth test have not been completed here.

Before using real company accounts, back up PostgreSQL and test separate KG/CTN stock, invoices, payments, reversals, expenses, ledger balances, permissions, filters, and report exports against sample data. The Customer Return Register is listed but has no return-entry model yet. Tax handling, bank statement reconciliation, automated backups, and accountant-reviewed posting rules remain outside this build.

The app binds to localhost by default. This package is intended for local development, not direct public internet exposure. Production deployment requires HTTPS, private database networking, secrets management, dependency/security review, and backup/restore testing.


## Requested UI and workflow additions

See `docs/REQUESTED-CHANGES.md` for the current additions: dark-by-default theme with a saved preference, editable invoice business details, expense receipt images, KG/CTN/BOTH product sale modes, and filter-aware chart/report work. Apply all pending migrations with `npm run db:migrate` after backing up the database.

## Bank reconciliation, scheduled backups and company logo

See `docs/BANK-RECONCILIATION-AND-BACKUPS.md` for bank statement import/matching API usage and Windows daily backup task setup. Company logo upload is available in Settings, including preview/removal and invoice display. The bank reconciliation feature in this update is API-based; a dedicated CSV upload screen is not part of this package.
