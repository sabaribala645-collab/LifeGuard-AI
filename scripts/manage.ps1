param([Parameter(Mandatory=$true)][ValidateSet('setup','init-env','infra','compose','migrate','api','web','worker','test','demo')][string]$Action)
$ErrorActionPreference = 'Stop'
$scriptPath = Join-Path $PSScriptRoot 'manage.py'
if (Get-Command py -ErrorAction SilentlyContinue) {
    & py -3 $scriptPath $Action
} else {
    & python $scriptPath $Action
}
exit $LASTEXITCODE
