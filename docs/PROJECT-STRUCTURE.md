# Project structure and conventions

All frontend components use JavaScript JSX (`.jsx`) and JavaScript modules (`.js`). No TypeScript or `.tsx` files are used.

```text
distribution-desk-v6.6-clean/
├── frontend/
│   ├── src/
│   │   ├── components/              # Login, MFA enrollment/verification, reusable controls
│   │   ├── pages/                   # React page compositions
│   │   ├── lib/api.js               # Same-origin API and CSRF helper
│   │   ├── App.jsx                  # React app and authentication gate
│   │   ├── main.jsx
│   │   ├── legacy-shell.css
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js               # Dev server binds to 127.0.0.1 and proxies /api
│   └── .env.example
├── backend/
│   ├── private/Distribution-Desk-V5.9.html # Exact original UI, served only after auth
│   ├── src/
│   │   ├── middleware/auth.js       # Active account, MFA and role checks
│   │   ├── routes/auth.js           # Password, Google OAuth, TOTP, user admin
│   │   ├── routes/data.js           # Protected foundation API
│   │   ├── security/mfa.js          # AES-GCM secret encryption and TOTP helpers
│   │   ├── app.js
│   │   ├── db.js
│   │   └── server.js                # Binds to 127.0.0.1 by default
│   ├── prisma/schema.prisma
│   ├── prisma/seed.js
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── ARCHITECTURE.md
│   ├── MIGRATION-NOTES.md
│   ├── PROJECT-STRUCTURE.md
│   ├── SECURITY-HARDENING.md
│   └── Distribution-Desk-V5.9-reference.html
├── MANUAL-INSTALL.md
├── README.md
└── .gitignore
```

## Conventions
- Keep reusable visual controls in `frontend/src/components/` and API calls in `frontend/src/lib/`.
- Keep authentication and permission checks server-side.
- Keep secrets in private `.env` files; never use `VITE_` variables for private credentials.
- Do not introduce `.ts` or `.tsx` files; use `.js` and `.jsx`.
- The V5.9 HTML is retained as a visual/reference artifact. The active interface is React and uses the authenticated API/database.
