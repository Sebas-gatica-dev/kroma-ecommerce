. (Join-Path $PSScriptRoot 'common.ps1')
Initialize-KromaLocal
Invoke-KromaCompose -CommandArguments @('exec', '-T', 'wpcli', 'wp', 'eval-file', '/opt/kroma/bin/seed.php')
Write-KromaCredentialNote
Write-Output 'Fixtures SDD-TEST y usuarios locales comprobados. IDs guardados en wordpress/.local/test-ids.json.'
