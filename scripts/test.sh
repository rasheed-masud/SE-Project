#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/out"

rm -rf "$OUT"
mkdir -p "$OUT"
find "$ROOT/src" -name '*.java' -print > "$OUT/sources.txt"
javac -Xlint:all -d "$OUT" @"$OUT/sources.txt"
java -cp "$OUT" tictactoe.test.AllTests

if command -v node >/dev/null 2>&1; then
  node --test "$ROOT/frontend/tests/mock-api.test.js" "$ROOT/frontend/tests/sounds.test.js" "$ROOT/frontend/tests/device.test.js"
else
  echo "Node.js was not found; skipping the frontend mock tests." >&2
fi
