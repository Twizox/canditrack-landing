param([switch]$Verify)
$ErrorActionPreference='Stop'
if (-not $IsWindows) { throw 'Windows et PowerShell 7 sont requis pour DPAPI.' }
Set-Location -LiteralPath $PSScriptRoot
$folder = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..\work\private-portal'))
$names=@('demo.kanso','demo.plume','demo.noria','demo.lierre')
if($Verify){$selections=1..4} else {
  Write-Host 'CandiTrack - entreprises fictives locales'
  Write-Host '1. Kanso Studio     - Developpement web'
  Write-Host '2. Atelier Plume    - Design et marketing'
  Write-Host '3. Noria Decision   - Data et gestion'
  Write-Host '4. Maison Lierre    - Recrutement et commerce'
  $choice=Read-Host 'Choisir une entreprise (1-4)'
  if ($choice -notmatch '^[1-4]$') {exit 1}
  $selections=@([int]$choice)
}
foreach($i in $selections){
  $file=Join-Path $folder ($names[$i-1]+'.dpapi')
  $protected=ConvertTo-SecureString -String ((Get-Content -Raw -LiteralPath $file).Trim())
  $options=@('open-company.mjs',[string]$i)
  if($Verify){$options+='--check'}
  [Net.NetworkCredential]::new('', $protected).Password | node @options
  if ($LASTEXITCODE -ne 0){exit 1}
}
