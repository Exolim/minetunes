# Builds extension packages for each browser into dist/
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $root "dist"
if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
New-Item -ItemType Directory -Path $dist | Out-Null

Add-Type -AssemblyName System.IO.Compression.FileSystem

function New-ExtensionZip([string]$name, [string]$manifestPath, [string[]]$files) {
    $stage = Join-Path $env:TEMP ("minetunes-ext-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $stage | Out-Null
    try {
        Copy-Item -LiteralPath $manifestPath -Destination (Join-Path $stage "manifest.json")
        foreach ($f in $files) {
            Copy-Item -LiteralPath (Join-Path $root $f) -Destination (Join-Path $stage $f)
        }
        $zip = Join-Path $dist $name
        [System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip)
        Write-Output "built $name"
    }
    finally {
        if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
    }
}

$js = @("page.js", "content.js", "background.js")
$chromiumManifest = Join-Path $root "manifest.json"
$firefoxDir = Join-Path $root "firefox"
$firefoxManifest = Join-Path $firefoxDir "manifest.json"

# Keep the firefox/ folder a complete standalone extension (manifest + scripts)
foreach ($f in $js) {
    Copy-Item -LiteralPath (Join-Path $root $f) -Destination (Join-Path $firefoxDir $f) -Force
}

foreach ($browser in @("chrome", "edge", "opera-gx", "yandex")) {
    New-ExtensionZip "minetunes-extension-$browser.zip" $chromiumManifest $js
}
New-ExtensionZip "minetunes-extension-firefox.zip" $firefoxManifest $js

# Installable Firefox package (.xpi) built from the standalone firefox/ folder.
# Firefox Release only installs signed add-ons permanently; the unsigned .xpi works
# in Firefox Developer Edition / ESR / Nightly with xpinstall.signatures.required=false,
# or can be submitted for signing on addons.mozilla.org.
[System.IO.Compression.ZipFile]::CreateFromDirectory($firefoxDir, (Join-Path $dist "minetunes-bridge.xpi"))
Write-Output "built minetunes-bridge.xpi"
