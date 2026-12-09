$ErrorActionPreference = 'Stop'

$phpCommand = Get-Command php -ErrorAction SilentlyContinue
if ($phpCommand) {
    $phpPath = $phpCommand.Source
} elseif (Test-Path 'C:\xampp\php\php.exe') {
    $phpPath = 'C:\xampp\php\php.exe'
} else {
    throw 'PHP was not found. Install PHP or XAMPP, then run this script again.'
}

$backendPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Push-Location $backendPath
try {
    & $phpPath -S 127.0.0.1:5000 router.php
} finally {
    Pop-Location
}
