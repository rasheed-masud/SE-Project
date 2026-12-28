#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/out"
PORT="${1:-8080}"

mkdir -p "$OUT"
find "$ROOT/src" -name '*.java' -print > "$OUT/sources.txt"
javac -d "$OUT" @"$OUT/sources.txt"

echo "Starting Tic-Tac-Toe API on http://localhost:$PORT ..."
java -cp "$OUT" tictactoe.api.GameHttpServer "$PORT"
