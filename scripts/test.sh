#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/out"

# javac reads the @sources file as plain text and is a native binary on Windows.
# Git Bash's `find "$ROOT"` emits MSYS-style paths (/c/Users/...) that javac cannot
# resolve, so emit POSIX relative paths and run from ROOT instead. This works the
# same on Linux and macOS, where the paths were already relative-safe.
cd "$ROOT"

rm -rf "$OUT"
mkdir -p "$OUT"
find src -name '*.java' -print > "$OUT/sources.txt"
javac -Xlint:all -d "$OUT" "@$OUT/sources.txt"
java -cp "$OUT" tictactoe.test.AllTests

if command -v node >/dev/null 2>&1; then
  node --test "$ROOT/frontend/tests/mock-api.test.js" "$ROOT/frontend/tests/sounds.test.js"
else
  echo "Node.js was not found; skipping the frontend mock tests." >&2
fi
