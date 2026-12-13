# V5.9 dashboard visual alignment

The V6.6 React dashboard has been restyled and reorganized to follow the supplied V5.9 reference screenshot and `Distribution Desk - VERSION 5.9 FULL SCRIPT CLEAN FINAL QA.html`.

Changes:
- Four compact KPI cards for Sales, Receivables, Bank + Cash, and Net Profit / Loss.
- Monthly sales target panel with progress and target navigation.
- This Month invoice, paid, and outstanding summary.
- Sales Overview and Net Profit Analysis panels in a two-column desktop layout.
- Profit composition and calculation note.
- Low Stock and Recent Invoices retained below the primary dashboard panels.
- Responsive single-column layouts for smaller screens.
- All displayed financial values continue to come from the V6.6 API response; the reference HTML is not embedded and its localStorage transaction model is not used.

Data note:
The dashboard displays optional monthly target summary properties only when the API provides them. The target navigation remains available to manage saved targets. Missing optional summary values display as zero rather than fabricated values.

Verification:
- `node --test backend/test/*.test.js`: 20 tests passed.
- `npm install --ignore-scripts` did not finish before the environment timeout, so a Vite production build and browser screenshot comparison were not completed.
