# Bank reconciliation and scheduled backups

## Bank statement import

The authenticated API supports additive, duplicate-safe statement imports at `POST /api/data/bank-reconciliation/import` with JSON shaped as:

```json
{"rows":[{"date":"2026-12-01","description":"Customer transfer","reference":"TRX-123","moneyIn":25000,"moneyOut":0}]}
```

Each row must have a date, description, and exactly one non-zero direction (`moneyIn` or `moneyOut`). Re-importing the same date, description, reference and amounts is ignored. View imported lines at `GET /api/data/bank-reconciliation`. Match an imported row to an existing BANK ledger entry using `POST /api/data/bank-reconciliation/:id/match` with `{"ledgerEntryId":"..."}`. Matching requires exact calendar date and amount and does not create a second accounting entry. Only ADMIN can import; ADMIN and MANAGER can view and match. The current release exposes the API workflow; a dedicated CSV upload/reconciliation screen is not included yet.

## Daily scheduled PostgreSQL backups (Windows)

1. Install PostgreSQL command-line tools and confirm `pg_dump` and `pg_restore` are on PATH.
2. Open PowerShell as the Windows account that will own the scheduled task.
3. From the project root, run:

```powershell
.\backend\scripts\register-daily-backup.ps1 -DatabaseUrl "postgresql://USER:PASSWORD@127.0.0.1:5432/DATABASE?schema=public" -Time "02:00" -RetentionDays 30
```

The script registers a daily Windows Scheduled Task, protects the connection string using Windows DPAPI for the current account, writes verified custom-format dumps, and prunes backups older than the retention period. Keep the backup directory on a separate drive or protected storage where possible.

Test the task immediately:

```powershell
Start-ScheduledTask -TaskName "DistributionDesk-PostgreSQL-DailyBackup"
Get-ScheduledTaskInfo -TaskName "DistributionDesk-PostgreSQL-DailyBackup"
```

Restore only into a separate test database first using `backend/scripts/restore-postgres.ps1`. A successful dump/list check is not a substitute for a periodic restore test. The task runs as the Windows account that registered it; that account must retain permission to connect to PostgreSQL and write to the backup directory.

## Company logo

The Settings page already supports PNG, JPG and WebP logo selection (up to 1 MB), preview, removal, app/login branding and optional invoice display. The image is stored in the existing AppSetting JSON record as a data URL. No schema migration is required for logo settings.
