. (Join-Path $PSScriptRoot 'common.ps1')
Initialize-KromaLocal
Invoke-KromaCompose -CommandArguments @('up', '--detach', '--wait', '--wait-timeout', '180', 'db', 'wordpress', 'wpcli')
# Bootstrap PHP lee la contraseña desde el archivo privado montado, nunca desde argv.
Invoke-KromaCompose -CommandArguments @('exec', '-T', 'wpcli', 'wp', 'eval-file', '/opt/kroma/bin/bootstrap.php', '--skip-wordpress')
& (Join-Path $PSScriptRoot 'wp.ps1') plugin is-installed woocommerce 2>$null | Out-Null
$installed = $LASTEXITCODE -eq 0
if (-not $installed) {
    Invoke-KromaCompose -CommandArguments @('exec', '-T', 'wpcli', 'wp', 'plugin', 'install', 'woocommerce', '--version=11.3.1', '--activate')
} else {
    Invoke-KromaCompose -CommandArguments @('exec', '-T', 'wpcli', 'wp', 'plugin', 'activate', 'woocommerce')
}
& (Join-Path $PSScriptRoot 'seed.ps1')
Write-Output 'KROMA local disponible en http://localhost:8080/wp-admin/ . Credenciales en wordpress/.local/credentials.md.'
