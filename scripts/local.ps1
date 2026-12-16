param([switch]$Admin, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Join-Path $PSScriptRoot '..')
$env:CT_MODE='test'
$env:PORT='8790'
$env:CT_DATA_DIR=[IO.Path]::GetFullPath((Join-Path (Get-Location) '..\..\work\private-portal'))
New-Item -ItemType Directory -Force -Path $env:CT_DATA_DIR | Out-Null
$keyFile=Join-Path $env:CT_DATA_DIR 'master.dpapi'
if (-not (Test-Path -LiteralPath $keyFile)) {
  if(Test-Path -LiteralPath (Join-Path $env:CT_DATA_DIR 'comptes-test.sqlite')) {throw 'Cle absente. Restaurer la cle du compte Windows.'}
  $bytes=New-Object byte[] 32
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  $rng.Dispose()
  $key=ConvertTo-SecureString -String ([BitConverter]::ToString($bytes).Replace('-','')) -AsPlainText -Force
  ConvertFrom-SecureString $key | Set-Content -LiteralPath $keyFile -Encoding ascii
}
$secure=Get-Content -Raw -LiteralPath $keyFile
$protected=ConvertTo-SecureString -String ($secure.Trim())
$env:CT_MASTER_KEY=[Net.NetworkCredential]::new('', $protected).Password
try {
  if ($Admin) {
    $password=Read-Host 'Nouveau mot de passe admin local (15 a 128 caracteres)' -AsSecureString
    $confirm=Read-Host 'Confirmer le mot de passe' -AsSecureString
    $first=[Net.NetworkCredential]::new('', $password).Password
    if($first -cne [Net.NetworkCredential]::new('', $confirm).Password) {throw 'Confirmation incorrecte'}
    $OutputEncoding=[Text.UTF8Encoding]::new($false)
    $first | node server/portal.mjs --reset-admin
    if($LASTEXITCODE -ne 0){throw 'Initialisation refusee'}
    Write-Output 'Compte admin local pret. Les anciennes sessions admin ont ete fermees.'
  } else {
    if (-not (Test-Path -LiteralPath 'dist-portal/index.html')) {throw 'Compiler avec npm run build:portal'}
    if (-not $NoBrowser) {Write-Output 'Ouvrez http://127.0.0.1:8790/canditrack-landing/ dans votre navigateur.'}
    node server/portal.mjs --local-start
    if($LASTEXITCODE -ne 0){throw 'Demarrage impossible'}
  }
} finally {
  $env:CT_MASTER_KEY=$null
  $first=$null
}
