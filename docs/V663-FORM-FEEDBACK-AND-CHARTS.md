# V6.6.3 dashboard responsiveness and form feedback

## Responsive charts
The reference dashboard chart layout uses a two-column chart region on wide screens and collapses to one column below 1050px. Dashboard KPI cards collapse to two columns below 1050px and remain two columns on small screens. Target and lower dashboard panels also collapse for narrow viewports. Bar charts use fluid containers and percentage heights rather than fixed pixel widths.

## Chart hover details
Sales bars and comparison bars expose native title tooltips with the month and formatted values. Profit composition exposes a title and accessible label with sales, COGS, expenses, and net profit. Legend rows expose individual value tooltips.

## Required fields and notifications
Required fields rendered by the shared form helper display a small red asterisk. Native HTML required validation remains enabled. When a required field is missing, the form displays an error toast naming the field. Successful create/update operations display a success toast with an icon. Save failures display an error toast with an icon and retain the inline error message. Toasts dismiss automatically after 4.2 seconds and can be dismissed manually.

## Database/server status
These frontend changes do not repair or prove the state of a user's local PostgreSQL database. Run the supplied pending Prisma migrations against the intended database and verify `npx prisma migrate status` before treating earlier P2021/P2022 errors as resolved. Do not run `prisma migrate reset` on a database containing business records.
