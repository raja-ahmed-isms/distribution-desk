# Notification centre

V6.6.4 adds a persistent, per-user notification centre in the top bar. The bell displays an unread badge and opens a dropdown with recent history. Users can mark one item read or mark all read.

Events currently covered:
- New invoice created
- Payment recorded
- Product at or below its configured low-stock threshold
- Customer invoice outstanding for more than 30 days

Toast messages remain enabled for immediate feedback after form actions. The notification centre is for events and reminders that should remain available after the toast disappears.

Database update: `npm run db:generate` then `npm run db:migrate`. Migration `202612020002_notification_centre` creates the notification table and indexes without dropping existing data.
