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
$firefoxManifest = Join-Path $root "firefox\manifest.json"

foreach ($browser in @("chrome", "edge", "opera-gx", "yandex")) {
    New-ExtensionZip "minetunes-extension-$browser.zip" $chromiumManifest $js
}
New-ExtensionZip "minetunes-extension-firefox.zip" $firefoxManifest $js
