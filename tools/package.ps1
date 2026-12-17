# PowerShell 7. Reuse the original WebAssembly build and replace the web client.
param([Parameter(Mandatory)][string]$InputWgt, [Parameter(Mandatory)][string]$OutputWgt)
$ErrorActionPreference = 'Stop'
if ((Get-FileHash -LiteralPath $InputWgt).Hash -ne '00C20F3BEA765890FA8FB6816AEBBC0AE1F3195C6ED9D95A5A8CE7368F31FFD6') {
    throw 'Expected the OneLiberty v1.2.1 Moonlight.wgt release.'
}
$root = (Resolve-Path "$PSScriptRoot/..").Path
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputWgt)
$files = @{
    'index.html' = 'wasm/index.html'
    'static/js/utils.js' = 'static/js/utils.js'
}
foreach ($name in 'common','gamepad','i18n','index','messages','navigation','remote_controller','stream_tools') {
    $files["platform/$name.js"] = "wasm/platform/$name.js"
}
$version = ([xml](Get-Content "$root/res/config.xml" -Raw)).widget.version
[IO.File]::Copy((Resolve-Path -LiteralPath $InputWgt).Path, $target, $false)
$zip = [IO.Compression.ZipFile]::Open($target, 'Update')
try {
    foreach ($name in 'signature1.xml','author-signature.xml') { $zip.GetEntry($name).Delete() }
    # Preserve the original TV's game-mode metadata.
    $entry = $zip.GetEntry('config.xml')
    $reader = [IO.StreamReader]::new($entry.Open())
    try { [xml]$manifest = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $manifest.widget.version = $version
    $entry.Delete()
    $stream = $zip.CreateEntry('config.xml').Open()
    try { $manifest.Save($stream) } finally { $stream.Dispose() }
    foreach ($name in $files.Keys) {
        $old = $zip.GetEntry($name)
        if ($old) { $old.Delete() }
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $root $files[$name]), $name)
    }
} finally { $zip.Dispose() }
