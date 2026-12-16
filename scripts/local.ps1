param([switch]$Admin, [switch]$NoBrowser, [switch]$Seed)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Windows et PowerShell 7 sont requis pour DPAPI.' }
if ($Admin -and $Seed) { throw 'Initialisez le compte admin avant les entreprises.' }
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
  if ($Seed) {
    if (-not (Test-Path -LiteralPath (Join-Path $env:CT_DATA_DIR 'comptes-test.sqlite'))) {
      throw 'Initialisez le compte admin ou demarrez le portail local avant cet import.'
    }
    $credentials = @{}
    foreach ($name in 'demo.kanso','demo.plume','demo.noria','demo.lierre') {
      $file = Join-Path $env:CT_DATA_DIR ($name+'.dpapi')
      if (-not (Test-Path -LiteralPath $file)) {
        $bytes = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
        $value = ConvertTo-SecureString -AsPlainText -Force -String ([Convert]::ToBase64String($bytes))
        ConvertFrom-SecureString $value | Out-File -LiteralPath $file -Encoding ascii -NoClobber
      }
      $value = ConvertTo-SecureString -String ((Get-Content -Raw -LiteralPath $file).Trim())
      $credentials[$name] = [Net.NetworkCredential]::new('', $value).Password
    }
    $credentials | ConvertTo-Json -Compress | node server/portal.mjs --seed-demo
    if ($LASTEXITCODE -ne 0) { throw 'Import impossible.' }
  } elseif ($Admin) {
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
  $credentials=$null
  $first=$null
}
