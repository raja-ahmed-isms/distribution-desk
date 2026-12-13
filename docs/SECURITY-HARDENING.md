# V6.6 local security checklist

## Before first launch
- Generate fresh `SESSION_SECRET` and `MFA_ENCRYPTION_KEY` values using the Node.js commands in `README.md`. Never reuse the example values.
- Use a dedicated PostgreSQL role, not the `postgres` superuser. Keep PostgreSQL bound to localhost.
- Keep `backend/.env` private; it is ignored by Git. Never put secrets in frontend environment variables.
- Do not enable `ALLOW_LAN_BIND`. Keep `BIND_HOST=127.0.0.1`, Vite host `127.0.0.1`, and `TRUST_PROXY_HOPS=0` for local use.
- Create a unique administrator password of at least 14 characters. Enroll a TOTP authenticator on first sign-in.

## Runtime controls in the code
- Argon2id password hashing and database-backed server-side sessions.
- Session ID regeneration during authentication; four-hour rolling cookie and twelve-hour absolute authentication age.
- Mandatory TOTP enrollment and verification for all active users, including Google OAuth users; TOTP secrets are encrypted using AES-256-GCM. Eight single-use recovery codes are shown once and stored only as keyed hashes.
- CSRF synchronizer token bound to the server-side session, plus explicit CORS origin allowlisting.
- Per-route rate limits for password login, MFA verification, and Google OAuth initiation.
- Protected API routes and role checks; active account and current role are rechecked against PostgreSQL on protected requests.
- Strict Zod schemas, JSON body-size limits, Helmet security headers, no-store API responses, generic server errors.
- Database transactions for invoice/stock/payment/expense posting and paired debit/credit entries for supported postings.
- Local development blocks remote PostgreSQL hosts by default and binds API to loopback.

## After setup
- Check that API, Vite, and PostgreSQL bind only to `127.0.0.1` or `::1`, not `0.0.0.0` or `::`. The API and Vite are configured for loopback by default; inspect PostgreSQL `listen_addresses` and Windows Firewall manually.
- Review Windows Firewall rules. This local script does not scan from another computer or the internet.
- Test with separate ADMIN, MANAGER, and STAFF accounts. Verify that a staff user receives HTTP 403 for financial, reports, settings, and user-management endpoints.
- Verify that requests without a valid CSRF token are rejected, inactive users lose access, TOTP codes cannot be reused, recovery codes work once only, and login/MFA rate limits activate.
- Back up PostgreSQL and test restoring to a separate local database before relying on it.

## Limits
These controls reduce common risks but do not prove that the system is secure. Full security verification requires installing dependencies, running a vulnerability audit, applying database migrations, testing all roles and workflows, and running external network/security tests. Do not expose this development setup directly to the internet.
