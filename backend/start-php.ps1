$ErrorActionPreference = 'Stop'

$phpCommand = Get-Command php -ErrorAction SilentlyContinue
if ($phpCommand) {
    $phpPath = $phpCommand.Source
} elseif (Test-Path 'C:\xampp\php\php.exe') {
    $phpPath = 'C:\xampp\php\php.exe'
} else {
    throw 'PHP was not found. Install PHP or XAMPP, then run this script again.'
}

& $phpPath -S localhost:5000 router.php
