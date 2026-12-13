# Manual Windows installation

For a brand-new local database, install Node.js 22 LTS and PostgreSQL 16 or newer, then:

1. Extract the project and open PowerShell in the project root.
2. Run `npm install`.
3. Create a PostgreSQL role and database using `CREATE-LOCAL-DATABASE.sql` after replacing its password placeholder.
4. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
5. Set `DATABASE_URL`, session/MFA keys, and first-admin values in `backend/.env`.
6. Run `npm run db:generate` and `npm run db:migrate`.
7. Run `npm run seed` once for the first administrator only, then set `ALLOW_ADMIN_SEED=false` and clear `BOOTSTRAP_ADMIN_PASSWORD`.
8. Run `npm run dev` and open `http://localhost:5173`.

For the user's existing V6.6 database and administrator, **do not create a new database and do not run the seed command**. Follow `docs/UPGRADE-EXISTING-V66.md` instead.
