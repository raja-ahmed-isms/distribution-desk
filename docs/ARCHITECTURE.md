# Architecture

```text
Browser (localhost only)
  └── React + Vite + Tailwind (JSX)
       └── Express REST API (127.0.0.1:4000)
            ├── Helmet, explicit CORS, session-bound CSRF, rate limits
            ├── Argon2id login + Google OAuth + mandatory TOTP MFA + one-time recovery codes
            ├── current-user/role checks on protected API requests
            └── Prisma ORM
                 └── PostgreSQL bound to localhost
                      ├── normalized business records, stock movements, and accounting ledger rows
                      ├── server-side sessions
                      └── audit log
```

Secrets live only in `backend/.env`. The frontend does not connect to PostgreSQL directly and does not store bearer tokens in localStorage. The original V5.9 HTML is retained in `backend/private/` and `docs/` only for comparison; there is no route that serves it to the browser.

The intended local network surface is the Vite development server on `127.0.0.1:5173`, the API on `127.0.0.1:4000`, and PostgreSQL on localhost. Verify actual listener addresses and firewall settings on the computer; source defaults alone cannot prove that no port is exposed.
