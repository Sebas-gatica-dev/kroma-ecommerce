. (Join-Path $PSScriptRoot 'common.ps1')
# El PHP comprueba IDs registrados, tipo y prefijo. No usa búsquedas globales de borrado.
Invoke-KromaCompose -CommandArguments @('exec', '-T', 'wpcli', 'wp', 'eval-file', '/opt/kroma/bin/clean.php')
