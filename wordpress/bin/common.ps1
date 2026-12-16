$ErrorActionPreference = 'Stop'
$script:KromaWordPressRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$script:KromaLocalRoot = Join-Path $script:KromaWordPressRoot '.local'

function Invoke-KromaCompose {
    param([Parameter(Mandatory = $true)][string[]]$CommandArguments)
    & docker compose --project-name kroma --project-directory $script:KromaWordPressRoot --env-file (Join-Path $script:KromaWordPressRoot '.env') --file (Join-Path $script:KromaWordPressRoot 'compose.yaml') @CommandArguments
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose falló (exit $LASTEXITCODE). Revisar el estado antes de repetir una operación con efectos." }
}

function New-KromaSecret {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
}

function Initialize-KromaLocal {
    foreach ($path in @($script:KromaLocalRoot, (Join-Path $script:KromaWordPressRoot 'wp-content/mu-plugins'), (Join-Path $script:KromaWordPressRoot 'tests'))) {
        New-Item -ItemType Directory -Path $path -Force | Out-Null
    }
    $envPath = Join-Path $script:KromaWordPressRoot '.env'
    $credentialsPath = Join-Path $script:KromaLocalRoot 'credentials.json'
    if (-not (Test-Path -LiteralPath $envPath)) {
        if (Test-Path -LiteralPath $credentialsPath) { throw 'Existe credentials.json pero falta .env. Recuperar el entorno; no regenerar credenciales silenciosamente.' }
        $credentials = [ordered]@{
            siteUrl = 'http://localhost:8080'
            users = [ordered]@{
                admin = @{ login = 'sdd-admin'; password = (New-KromaSecret) }
                shopManager = @{ login = 'sdd-shop-manager'; password = (New-KromaSecret) }
                editor = @{ login = 'sdd-editor'; password = (New-KromaSecret) }
                customer = @{ login = 'sdd-customer'; password = (New-KromaSecret) }
            }
        }
        $envText = @(
            'MARIADB_DATABASE=kroma', 'MARIADB_USER=kroma',
            ('MARIADB_PASSWORD=' + (New-KromaSecret)), ('MARIADB_ROOT_PASSWORD=' + (New-KromaSecret)),
            'WORDPRESS_ADMIN_USER=sdd-admin', ('WORDPRESS_ADMIN_PASSWORD=' + $credentials.users.admin.password),
            'WORDPRESS_ADMIN_EMAIL=sdd-admin@kroma.local', 'WORDPRESS_SITE_TITLE=KROMA local',
            'KROMA_REVALIDATE_SECRET=', 'KROMA_REVALIDATE_URL='
        ) -join "`n"
        [System.IO.File]::WriteAllText($envPath, $envText + "`n", [System.Text.UTF8Encoding]::new($false))
        [System.IO.File]::WriteAllText($credentialsPath, ($credentials | ConvertTo-Json -Depth 6), [System.Text.UTF8Encoding]::new($false))
        Write-Output 'Configuración local generada. Los secretos se guardaron fuera de Git y no se muestran.'
    }
    if (-not (Test-Path -LiteralPath $credentialsPath)) { throw 'Falta wordpress/.local/credentials.json. No se regeneran contraseñas de una instalación existente.' }
}

function Write-KromaCredentialNote {
    $credentials = Get-Content -Raw -LiteralPath (Join-Path $script:KromaLocalRoot 'credentials.json') | ConvertFrom-Json
    $lines = @('# Credenciales locales KROMA', '', 'Archivo privado de desarrollo. No copiar a Git, chats ni capturas.', '', '| Rol | Usuario | Contraseña |', '| --- | --- | --- |')
    foreach ($user in $credentials.users.PSObject.Properties) { $lines += "| $($user.Name) | $($user.Value.login) | $($user.Value.password) |" }
    [System.IO.File]::WriteAllText((Join-Path $script:KromaLocalRoot 'credentials.md'), ($lines -join "`n") + "`n", [System.Text.UTF8Encoding]::new($false))
}
