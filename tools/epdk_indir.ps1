# TOSUN - EPDK public REST, one unfiltered GET request only.
# Run: powershell.exe -NoProfile -File .\tools\epdk_indir.ps1
# If script execution is restricted, use the documented interactive commands instead.
param([string]$OutputDirectory = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'TOSUN-EPDK'))
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$OutputDirectory = (Resolve-Path $OutputDirectory).Path
$last = Join-Path $OutputDirectory 'last-attempt-utc.txt'
$now = [DateTimeOffset]::UtcNow
if (Test-Path $last) {
    $prev = [DateTimeOffset]::Parse((Get-Content $last -Raw).Trim())
    if ($now -lt $prev.AddHours(1)) {
        throw ('Local helper cooldown until: ' + $prev.AddHours(1).ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss zzz') + '. No request sent.')
    }
}
Write-Host 'Unfiltered EPDK query: confirm at least 1 hour since ANY previous EPDK request, including manual queries.'
if ((Read-Host 'Type EVET to send one request') -ne 'EVET') { return }
$folder = Join-Path $OutputDirectory ('epdk-' + $now.ToString('yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $folder | Out-Null
$payload = Join-Path $folder 'epdk-istek.json'
$headers = Join-Path $folder 'epdk-headers.txt'
$body = Join-Path $folder 'epdk-istasyonlar.json'
[IO.File]::WriteAllText($payload, '{}', [Text.Encoding]::ASCII)
# Record attempt before transmission; not a substitute for the provider's actual limits.
[IO.File]::WriteAllText($last, [DateTimeOffset]::UtcNow.ToString('o'), [Text.Encoding]::ASCII)
$code = & curl.exe -sS --max-time 180 -X GET 'https://apigateway.epdk.gov.tr/sarjIstasyonlari' -H 'Content-Type: application/json' -H 'Accept: application/json' --data-binary "@$payload" -D $headers -o $body -w '%{http_code}'
$exit = $LASTEXITCODE
Write-Host "HTTP $code / curl exit $exit"
if ($exit -ne 0 -or $code -ne '200' -or -not (Test-Path $body)) {
    Write-Warning "Request failed. Do not re-query immediately. Old downloads were not overwritten. Diagnostic folder: $folder"
    return
}
# The app checks numRows, schema, identifiers, sockets, and coordinates before committing.
Write-Host "Download received: $((Get-Item $body).Length) bytes. Validate by importing in TOSUN."
Write-Host "Folder: $folder"
Write-Host 'Select epdk-istasyonlar.json and optionally epdk-headers.txt in TOSUN.'
