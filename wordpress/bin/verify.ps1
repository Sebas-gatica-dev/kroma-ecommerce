[CmdletBinding()]
param([ValidateSet('all', 'roles', 'native', 'changed')][string]$Only = 'all')
$ErrorActionPreference = 'Stop'
$wordpressRoot = Split-Path -Parent $PSScriptRoot
$testExit = 1
try {
    & (Join-Path $PSScriptRoot 'wp.ps1') eval-file /opt/kroma/tests/prepare-auth.php
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo preparar la autenticación de pruebas.' }
    & (Join-Path $PSScriptRoot 'wp.ps1') eval-file /opt/kroma/tests/inspect.php
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron consultar versiones y capacidades.' }
    & (Join-Path $PSScriptRoot 'wp.ps1') eval-file /opt/kroma/tests/verify-crud.php
    if ($LASTEXITCODE -ne 0) { throw 'Falló la validación de escritura CRUD.' }
    node (Join-Path $wordpressRoot 'tests/verify.mjs') "--only=$Only"
    $testExit = $LASTEXITCODE
} finally {
    & (Join-Path $PSScriptRoot 'wp.ps1') eval-file /opt/kroma/tests/cleanup-auth.php
    if ($LASTEXITCODE -ne 0) { $testExit = 1; Write-Error 'Falló revocar autenticación temporal; revisar wordpress/.local/verify-auth.json sin publicarlo.' }
}
exit $testExit
