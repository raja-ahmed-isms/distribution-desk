[CmdletBinding()]
param(
    [Parameter()]
    [string]$BaseUrl
)
)

$ErrorActionPreference = "Stop"

function ConvertFrom-SecurePrompt {
    param([Parameter(Mandatory=$true)][string]$Prompt)

    $secureValue = Read-Host -Prompt $Prompt -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureValue)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        $secureValue.Dispose()
    }
}

if ([string]::IsNullOrWhiteSpace($BaseUrl)) {
    $BaseUrl = Read-Host "Enter your deployed site URL (for example, your Netlify site address)"
}

$BaseUrl = $BaseUrl.TrimEnd("/")
$uri = $null
if (-not [Uri]::TryCreate($BaseUrl, [UriKind]::Absolute, [ref]$uri)) {
    throw "Enter a valid site URL."
}
if ($uri.Scheme -ne "https") {
    throw "Administrator setup must use HTTPS."
}

Write-Host ""
Write-Host "One-time Distribution Desk administrator setup" -ForegroundColor Cyan
Write-Host "This script sends the setup details directly to your site over HTTPS."
Write-Host "Do not share the setup secret or administrator password."
Write-Host ""

$name = Read-Host "Administrator full name"
$email = Read-Host "Administrator email"
$bootstrapSecret = ConvertFrom-SecurePrompt "One-time BOOTSTRAP_SECRET from Netlify"
$password = ConvertFrom-SecurePrompt "New administrator password (minimum 14 characters)"
$confirmPassword = ConvertFrom-SecurePrompt "Confirm administrator password"

if ([string]::IsNullOrWhiteSpace($name) -or $name.Trim().Length -lt 2) {
    throw "Enter an administrator name with at least 2 characters."
}
if ($email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') {
    throw "Enter a valid administrator email address."
}
if ($bootstrapSecret.Length -lt 32) {
    throw "BOOTSTRAP_SECRET must contain at least 32 characters."
}
if ($password.Length -lt 14) {
    throw "The administrator password must contain at least 14 characters."
}
if ($password -cne $confirmPassword) {
    throw "The passwords do not match."
}

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$csrfUri = "$BaseUrl/api/auth/csrf"
$bootstrapUri = "$BaseUrl/api/auth/bootstrap"

try {
    $csrfResponse = Invoke-RestMethod -Method Get -Uri $csrfUri -WebSession $session -TimeoutSec 30
    if ([string]::IsNullOrWhiteSpace($csrfResponse.csrfToken)) {
        throw "The site did not return a CSRF token. Check the deployment and API routing."
    }

    $headers = @{
        "X-CSRF-Token" = $csrfResponse.csrfToken
        "X-Bootstrap-Secret" = $bootstrapSecret
    }
    $body = @{
        name = $name.Trim()
        email = $email.Trim().ToLowerInvariant()
        password = $password
    } | ConvertTo-Json -Compress

    $result = Invoke-RestMethod -Method Post -Uri $bootstrapUri -WebSession $session -Headers $headers -ContentType "application/json" -Body $body -TimeoutSec 30

    if ($result.mfaRequired -ne $true -or $result.setupRequired -ne $true) {
        throw "The server response was unexpected. Do not assume setup completed."
    }

    Write-Host ""
    Write-Host "Administrator account created." -ForegroundColor Green
    Write-Host "Next steps:"
    Write-Host "1. In Netlify, remove the BOOTSTRAP_SECRET environment variable and save."
    Write-Host "2. Trigger a new deployment so the function no longer has the setup secret."
    Write-Host "3. Open $BaseUrl and sign in with the administrator email and password."
    Write-Host "4. Complete authenticator setup and save the recovery codes somewhere private."
    Write-Host ""
    Write-Host "This script does not save your password or setup secret to a file."
}
catch {
    $message = $_.Exception.Message
    if ($_.Exception.Response) {
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseText = $reader.ReadToEnd()
            $reader.Dispose()
            if ($responseText) {
                try {
                    $errorJson = $responseText | ConvertFrom-Json
                    if ($errorJson.error) { $message = [string]$errorJson.error }
                } catch { }
            }
        } catch { }
    }
    Write-Error "Administrator setup failed: $message"
    Write-Host "No success is assumed. Check the Netlify function logs before trying again."
    exit 1
}
finally {
    $bootstrapSecret = $null
    $password = $null
    $confirmPassword = $null
    $body = $null
    $headers = $null
    $session = $null
}
