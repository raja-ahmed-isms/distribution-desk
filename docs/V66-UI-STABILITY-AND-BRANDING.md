# V6.6 UI stability and branding update

This update targets the Functional Completion package and does not add or alter database tables.

## Fixes

- Initialize module visibility state before deriving the sidebar navigation. Administrators see a loading placeholder until module visibility is retrieved, preventing the initial navigation flash and React temporal-dead-zone error.
- Map the Returns & Adjustments screen to the backend's `returns-adjustments` route.
- Use one sidebar scroll container, stable scrollbar space, non-translating hover states, and reduced-motion support to reduce sidebar repaint/flicker.
- Keep the sidebar, workspace, tables, settings grids, modal and invoice preview within responsive viewport widths.

## Administrator branding settings

Settings now supports:

- Application name shown in the workspace sidebar and login screen.
- Login heading and supporting text.
- Company/login logo upload (PNG, JPG or WebP, maximum 1 MB).
- Invoice logo visibility.
- Invoice template selection: Modern, Classic, Compact.
- Invoice terms and conditions.
- Existing company name, address, phone, email, tax number, invoice title, prefix, footer, currency and theme settings.

The logo is stored as a data URL in the existing `AppSetting` JSON value table. The login screen reads only the five public branding values through `GET /api/auth/branding`; this endpoint does not expose other application settings or account data.

## Database compatibility

No new Prisma model or SQL migration is required. The added settings use the existing `AppSetting` model and the branding endpoint uses the existing PostgreSQL table. Existing database records and authentication settings are not changed by this update.

## Verification

- Backend JavaScript syntax: passed.
- Frontend JSX parser check: passed.
- Automated backend/source-contract tests: 20 passed.
- ZIP integrity: verified after packaging.
- Dependency installation timed out in the build environment, so Vite production build and Prisma CLI validation could not be run.
- No live PostgreSQL instance or user's `desk3` environment was available here. Live database, login, and browser acceptance testing remain required.
