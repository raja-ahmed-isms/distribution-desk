param(
  [Parameter(Mandatory=$true)][string]$DatabaseUrl,
  [string]$BackupDirectory = (Join-Path $PSScriptRoot '..\..\backups'),
  [int]$RetentionDays = 30
)
$ErrorActionPreference = 'Stop'
$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) { throw 'pg_dump was not found. Install PostgreSQL command-line tools and add its bin folder to PATH.' }
if ($RetentionDays -lt 1) { throw 'RetentionDays must be at least 1.' }
New-Item -ItemType Directory -Force -Path $BackupDirectory | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$file = Join-Path $BackupDirectory "distribution-desk-$stamp.dump"
& $pgDump.Source --dbname=$DatabaseUrl --format=custom --no-owner --file=$file
if ($LASTEXITCODE -ne 0) { Remove-Item $file -ErrorAction SilentlyContinue; throw "pg_dump failed with exit code $LASTEXITCODE" }
$verify = Get-Command pg_restore -ErrorAction SilentlyContinue
if ($verify) { & $verify.Source --list $file | Out-Null; if ($LASTEXITCODE -ne 0) { throw 'Backup archive verification failed.' } }
Get-ChildItem -Path $BackupDirectory -Filter 'distribution-desk-*.dump' -File | Where-Object LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) | Remove-Item -Force
Write-Output "Backup created: $file"
