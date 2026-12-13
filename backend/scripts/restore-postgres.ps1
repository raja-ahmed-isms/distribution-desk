param(
  [Parameter(Mandatory=$true)][string]$DatabaseUrl,
  [Parameter(Mandatory=$true)][string]$BackupFile
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $BackupFile -PathType Leaf)) { throw 'Backup file does not exist.' }
$pgRestore = Get-Command pg_restore -ErrorAction SilentlyContinue
if (-not $pgRestore) { throw 'pg_restore was not found. Install PostgreSQL command-line tools and add its bin folder to PATH.' }
Write-Warning 'Restore replaces objects in the target database. Confirm DATABASE_URL points to the intended recovery database and that a fresh backup exists.'
$confirm = Read-Host 'Type RESTORE to continue'
if ($confirm -cne 'RESTORE') { throw 'Restore cancelled.' }
& $pgRestore.Source --dbname=$DatabaseUrl --clean --if-exists --no-owner $BackupFile
if ($LASTEXITCODE -ne 0) { throw "pg_restore failed with exit code $LASTEXITCODE" }
Write-Output 'Restore command completed.'
