# PowerShell 7. Reuse the verified upstream WebAssembly build.
param([Parameter(Mandatory)][string]$InputWgt, [Parameter(Mandatory)][string]$OutputWgt)
$ErrorActionPreference = 'Stop'
if ((Get-FileHash -LiteralPath $InputWgt).Hash -ne '00C20F3BEA765890FA8FB6816AEBBC0AE1F3195C6ED9D95A5A8CE7368F31FFD6') {
    throw 'Expected the OneLiberty v1.2.1 Moonlight.wgt release.'
}
$source = (Get-Content "$PSScriptRoot/../wasm/platform/index.js" -Raw).Replace("`r","")
$match = [regex]::Match($source, '(?s)// Local customization for Tizen:.*?\n\}')
if (!$match.Success) { throw 'Missing Netflix handler' }
function Update-Entry($name, $needle, $replacement) {
    $entry = $zip.GetEntry($name)
    $reader = [IO.StreamReader]::new($entry.Open())
    try { $text = $reader.ReadToEnd() } finally { $reader.Dispose() }
    if ([regex]::Matches($text, [regex]::Escape($needle)).Count -ne 1) { throw "Unexpected content in $name" }
    $entry.Delete()
    $writer = [IO.StreamWriter]::new($zip.CreateEntry($name).Open())
    try { $writer.Write($text.Replace($needle,$replacement)) } finally { $writer.Dispose() }
}
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputWgt)
[IO.File]::Copy((Resolve-Path -LiteralPath $InputWgt).Path, $target, $false)
$zip = [IO.Compression.ZipFile]::Open($target,'Update')
try {
    $zip.GetEntry('signature1.xml').Delete()
    $zip.GetEntry('author-signature.xml').Delete()
    Update-Entry config.xml 'version="1.2.1"' 'version="1.2.2"'
    Update-Entry config.xml '</widget>' ('    <tizen:privilege name="http://tizen.org/privilege/application.launch"/>' + "`r`n" + '</widget>')
    Update-Entry platform/index.js 'tizen.application.getCurrentApplication().exit();' 'exitToNetflix();'
    $start = 'function showTerminateMoonlightDialog() {'
    Update-Entry platform/index.js $start ($match.Value + "`n`r`n" + $start)
} finally { $zip.Dispose() }
