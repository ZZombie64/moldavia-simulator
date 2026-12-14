# Fa partire la versione per Discord (npm run live) quando si accede a Windows: un collegamento nella
# cartella Esecuzione automatica, niente permessi di amministratore. Con -Togli lo leva.
# Da lanciare in un terminale normale, dalla cartella definitiva del progetto.
param([switch]$Togli)
$ErrorActionPreference = 'Stop'
$link = Join-Path ([Environment]::GetFolderPath('Startup')) 'Moldavia Simulator server.lnk'
if ($Togli) {
  if (Test-Path $link) { Remove-Item $link }
  Write-Host 'Avvio automatico tolto.'
  exit
}
$root = Split-Path $PSScriptRoot
if (-not (Test-Path (Join-Path $root '.env'))) { throw 'Manca il file .env: vedi README, Metterlo su Discord.' }
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$s.TargetPath = (Get-Command node).Source
$s.Arguments = 'scripts/live.mjs'
$s.WorkingDirectory = $root
$s.WindowStyle = 7 # ridotta a icona: si vede nella barra, chiuderla spegne il server
$s.Save()
Write-Host "Fatto: al prossimo accesso il server parte da solo da $root"
