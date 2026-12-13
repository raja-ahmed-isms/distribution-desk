# V6.6.7 Monthly Closing and Dashboard Fix

- Monthly Closing now loads its own `/data/month-closing` request rather than depending on unrelated products, customers, and invoices requests. This prevents a failure in another module from blocking the monthly closing screen.
- Added a visible loading state and preserved API error display.
- Adjusted chart layout to keep donut, legend, and bar chart within their panels at desktop, tablet, and phone widths. Dense daily labels wrap rather than overlapping.
- Added home dashboard sections for Sales Detail, 3-Month Business Trend, Repeat Customers, Most Selling Products, and V2 Business Snapshot. Values are derived from saved invoice and dashboard API data; no demo financial figures are inserted.

## Verification limits

The project dependencies could not be installed in this environment because `npm install` timed out. Therefore a frontend production build, automated test run, and live PostgreSQL/browser verification have not been completed. Run the installation and test commands on the target Windows machine before replacing the existing installation.
