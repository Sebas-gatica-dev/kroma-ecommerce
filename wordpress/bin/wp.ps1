. (Join-Path $PSScriptRoot 'common.ps1')
# Los argumentos no deben contener contraseñas. Para bootstrap se leen archivos locales.
& docker compose --project-name kroma --project-directory $script:KromaWordPressRoot --env-file (Join-Path $script:KromaWordPressRoot '.env') --file (Join-Path $script:KromaWordPressRoot 'compose.yaml') exec -T wpcli wp @args
exit $LASTEXITCODE
