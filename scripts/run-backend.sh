#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/out"
PORT="${1:-8080}"

# javac reads the @sources file as plain text and is a native binary on Windows.
# Git Bash's `find "$ROOT"` emits MSYS-style paths (/c/Users/...) that javac cannot
# resolve, so emit POSIX relative paths and run from ROOT instead. This works the
# same on Linux and macOS, where the paths were already relative-safe.
cd "$ROOT"

mkdir -p "$OUT"
find src -name '*.java' -print > "$OUT/sources.txt"
javac -d "$OUT" "@$OUT/sources.txt"

echo "Starting Tic-Tac-Toe API on http://localhost:$PORT ..."
java -cp "$OUT" tictactoe.api.GameHttpServer "$PORT"
