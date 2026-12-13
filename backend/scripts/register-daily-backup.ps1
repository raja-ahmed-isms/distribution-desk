param(
  [Parameter(Mandatory=$true)][string]$DatabaseUrl,
  [string]$BackupDirectory = (Join-Path $PSScriptRoot '..\\..\\backups'),
  [string]$TaskName = 'DistributionDesk-PostgreSQL-DailyBackup',
  [string]$Time = '02:00',
  [int]$RetentionDays = 30
)
$ErrorActionPreference = 'Stop'
$backupScript = (Resolve-Path (Join-Path $PSScriptRoot 'backup-postgres.ps1')).Path
$pwsh = (Get-Command powershell.exe -ErrorAction Stop).Source
# Store the connection string in a protected local config file, not in Task Scheduler arguments.
$configPath = Join-Path $PSScriptRoot 'backup-config.json'
$protectedUrl = ConvertFrom-SecureString (ConvertTo-SecureString $DatabaseUrl -AsPlainText -Force)
$config = @{ ProtectedDatabaseUrl=$protectedUrl; BackupDirectory=$BackupDirectory; RetentionDays=$RetentionDays } | ConvertTo-Json
Set-Content -Path $configPath -Value $config -Encoding UTF8
$wrapper = Join-Path $PSScriptRoot 'run-scheduled-backup.ps1'
$action = New-ScheduledTaskAction -Execute $pwsh -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$wrapper`""
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\\$env:USERNAME" -LogonType S4U -RunLevel Highest
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Description 'Daily verified PostgreSQL backup for Distribution Desk' -Force | Out-Null
Write-Output "Scheduled daily backup task '$TaskName' at $Time. Test it with: Start-ScheduledTask -TaskName '$TaskName'"
