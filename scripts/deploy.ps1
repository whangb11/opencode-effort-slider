$ErrorActionPreference = "Stop"

$source = Join-Path $PSScriptRoot "..\src"
$target = Join-Path $env:USERPROFILE ".config\opencode\plugins\effort-slider"

# Never clobber a directory that is not this plugin.
if (Test-Path $target) {
    $entries = @(Get-ChildItem -Force $target)
    if ($entries.Count -gt 0 -and -not (Test-Path (Join-Path $target "tui.tsx"))) {
        throw "Target exists and does not look like effort-slider; refusing to overwrite: $target"
    }
}

New-Item -ItemType Directory -Force -Path $target | Out-Null

# The deployed directory must stay on the conventional-entry layout: a
# package.json with name + exports would make Host.resolve go through exports.
$manifest = Join-Path $target "package.json"
if (Test-Path $manifest) {
    Remove-Item $manifest -Force
}

Copy-Item (Join-Path $source "tui.tsx") $target -Force
Copy-Item (Join-Path $source "slider.ts") $target -Force

Write-Host "Deployed to $target"
