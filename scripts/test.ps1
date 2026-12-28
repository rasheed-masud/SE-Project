$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "out"

if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force -Path $out | Out-Null

$sources = Get-ChildItem -Path (Join-Path $root "src") -Recurse -Filter *.java | ForEach-Object { $_.FullName }
& javac -Xlint:all -d $out @sources
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

& java -cp $out tictactoe.test.AllTests
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if (Get-Command node -ErrorAction SilentlyContinue) {
    & node --test (Join-Path $root "frontend\tests\mock-api.test.js") (Join-Path $root "frontend\tests\sounds.test.js") (Join-Path $root "frontend\tests\device.test.js")
    exit $LASTEXITCODE
} else {
    Write-Warning "Node.js was not found; skipping the frontend mock tests."
}
