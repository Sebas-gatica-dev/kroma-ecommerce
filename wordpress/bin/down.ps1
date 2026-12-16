. (Join-Path $PSScriptRoot 'common.ps1')
# Se conservan volúmenes, catálogo y archivos de la instalación.
Invoke-KromaCompose -CommandArguments @('down')
