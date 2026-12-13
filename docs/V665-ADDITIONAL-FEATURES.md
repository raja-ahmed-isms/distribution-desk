# V6.6.5 additional features

- Bank statement line storage and authenticated import/list/match endpoints.
- Duplicate-safe import based on SHA-256 of date, description, reference and amounts.
- Match guard requires the same date and exact debit/credit amount against a BANK ledger entry; reconciliation does not post duplicate accounting transactions.
- Windows daily scheduled backup registration, DPAPI-protected connection configuration, retention and archive verification.
- Existing Settings logo upload and invoice display confirmed in source; retained without duplicating the feature.

Limitations: this package adds the bank reconciliation API, not a dedicated CSV import UI. Scheduled task registration and a real backup/restore must be tested on the user's Windows/PostgreSQL installation. No live database test was possible in this environment.
