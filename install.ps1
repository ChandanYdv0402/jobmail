# JobMail installer: run by double-clicking "Install JobMail.cmd".
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$runtime = Join-Path $here 'runtime'
if (-not (Test-Path (Join-Path $runtime 'python.exe'))) {
    $url = 'https://www.python.org/ftp/python/3.14.11/python-3.14.11-embed-amd64.zip'
    $sha256 = '52B9775FE08EB7344068FB2EA161482CD78FDCCBBE921603271CD60AAAEC5964'
    $zip = Join-Path $env:TEMP 'jobmail-python.zip'
    Write-Host 'Downloading Python (about 12 MB) from python.org ...'
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $sha256) { throw 'The Python download failed its checksum. Try again.' }
    Expand-Archive -Path $zip -DestinationPath $runtime -Force
    Remove-Item $zip
}
Write-Host 'Scheduling the JobMail sender ...'
& (Join-Path $here 'install-task.ps1')
Write-Host 'Opening JobMail setup in your browser ...'
Start-Process -FilePath (Join-Path $here 'Setup JobMail.cmd')
