$ErrorActionPreference = 'Stop'
$configPath = Join-Path $PSScriptRoot 'backup-config.json'
if (-not (Test-Path $configPath)) { throw 'Backup configuration is missing. Run register-daily-backup.ps1 first.' }
$config = Get-Content $configPath -Raw | ConvertFrom-Json
$secureUrl = ConvertTo-SecureString $config.ProtectedDatabaseUrl
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureUrl)
try { $databaseUrl = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
& (Join-Path $PSScriptRoot 'backup-postgres.ps1') -DatabaseUrl $databaseUrl -BackupDirectory $config.BackupDirectory -RetentionDays $config.RetentionDays
if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw "Backup script failed: $LASTEXITCODE" }
