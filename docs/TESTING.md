# Testing & Verification

## 1. Automated Backend Test Suites

All backend suites are plain `main`-based test programs (no external test framework) collected in `tictactoe.test.AllTests`:

| Suite | What it verifies |
| --- | --- |
| `Day2Test` | `SessionStore` basics, move validation, win/draw evaluation |
| `Day3Test` | `GameService` move submission, invalid moves, win recorded once |
| `Day7Test` | PvAI with computer `X` (opening move + restart), `configurePlayers` before/after a move, AI never loses, HTTP round-trip |
| `AiOpponentTest` | Immediate win, immediate block, and exhaustive search proving the AI never loses as `X` or `O` |
| `GameServiceTest` | Creation defaults/symbol swap, validation errors, PvAI flows (human `X` and human `O`), `configurePlayers`, submit-move errors, scoreboard across restarts, restart/configure semantics, `getState` |
| `JsonUtilTest` | Escaping/quoting round-trip, state/error serialization, malformed input, trailing data, nesting depth limit, strict `getString`/`getInt` parsing |
| `HttpApiTest` | Live HTTP server on an ephemeral port: `/health`, all 5 endpoints, CORS headers, unknown `/api/*` JSON fallback, non-POST handling, preflight, malformed/oversized/deeply nested bodies, and `500 INTERNAL_ERROR` for unexpected exceptions |

Run everything (backend + frontend) with one command:

```powershell
# Windows (PowerShell)
.\scripts\test.ps1
```

```bash
# Linux / macOS
./scripts/test.sh
```

Or manually:

```bash
mkdir -p out
find src -name "*.java" > out/sources.txt
javac -Xlint:all -d out @out/sources.txt
java -cp out tictactoe.test.AllTests
```

Individual suites (for example `java -cp out tictactoe.test.HttpApiTest`) can also be run on their own.

## 2. Frontend Mock API Tests (Node)

`frontend/tests/mock-api.test.js` uses Node's built-in test runner (`node --test`) to load `mock-data.js` and `api.js` in a sandbox and verify:

- `createGame` validation (mode, symbol, name rules, duplicate names, non-string fields) and player/symbol swapping
- PvAI first-move behavior for human `X` and human `O`
- `submitMove` legality and exact error codes (`NOT_YOUR_TURN`, `CELL_OCCUPIED`, `CELL_OUT_OF_RANGE`, `MALFORMED_REQUEST`, `GAME_NOT_FOUND`, `GAME_ALREADY_FINISHED`)
- `restartGame`, `getState`, and `configurePlayers` state preservation and errors
- Scoreboard tracking for wins and draws across restarts
- Mock AI move choices matching the Java backend and never losing (exhaustive search)
- Live-mode error handling for timeouts (`TIMEOUT`, 10 s `AbortController`), network failures (`NETWORK_ERROR`), and invalid JSON (`BAD_RESPONSE`)

```bash
node --test frontend/tests/mock-api.test.js
```

## 3. Live HTTP API Verification

With `GameHttpServer` running on port `8080`, all endpoints are covered by `HttpApiTest` and were also verified manually:
- `POST /api/createGame` (`PVP` and `PVAI` with human `X` and `O`)
- `POST /api/configurePlayers` (valid updates before first move; `409 GAME_ALREADY_STARTED` after a move)
- `POST /api/submitMove` (turn advancement, win/draw evaluation, AI auto-reply)
- `POST /api/getState` (session retrieval)
- `POST /api/restartGame` (board reset while preserving `scoreboard` and `players`)
- `GET /health` (readiness check)

## 4. End-to-End Frontend + Backend Suite (Day 7)

Verified in browser at `http://localhost:8765/?live=1` against `GameHttpServer` (`http://localhost:8080`) with zero console or network errors:

1. **PvP Win:** Top-row win (`Alice` `X` vs `Bob` `O`), `.winning-cell` highlight, `Winner: Alice (X)`, `X Wins (Alice): 1`, `Games Played: 1`.
2. **Restart Keeps Scoreboard:** Board cleared while preserving `X Wins (Alice): 1`, `Games Played: 1`.
3. **PvP Draw:** Full 9-cell draw, `Status: Draw!`, `Winner: -`, `Draws: 1`, `Games Played: 2`.
4. **Refresh via `getState` & Page Reload:** `Refresh State` synced cleanly, and reloading the tab restored the active session and `Games Played: 2` via `localStorage`.
5. **PvAI (human `X`):** Human move `(0, 0)` triggered Computer `O` auto-reply at `(1, 1)`.
6. **PvAI (human `O`):** Game creation automatically triggered Computer `X` opening move at `(0, 0)`, and human `(0, 1)` triggered Computer `X` auto-reply at `(1, 0)`.
7. **Error & Mobile Checks (Day 6):** Verified `INVALID_NAME`, `GAME_ALREADY_STARTED` (`.message-error` red banner), and `375x812` mobile responsiveness with zero horizontal overflow.

## 5. Continuous Integration

`.github/workflows/ci.yml` runs on every push to `main`, every pull request, and on manual dispatch:

- **backend job:** JDK 21, compiles all sources with `-Xlint:all`, runs `tictactoe.test.AllTests`
- **frontend job:** Node.js 22, runs `node --test frontend/tests/mock-api.test.js`

## 6. Deliverable D6 NFR Alignment
- **NFR-USAB-1:** Plain-English error messages in `ErrorCode` rendered with error code + message in `#messageText`; request timeout surfaces a readable timeout message instead of locking the UI.
- **NFR-ROB-2:** `synchronized` `GameService` methods + frontend `setPendingState()` board/button lock during requests; request body size limit (16 KB), JSON nesting depth limit (64), and JSON `500 INTERNAL_ERROR` fallback for unexpected exceptions.
- **NFR-PORT-2:** Separate frontend origin (`8765`) calling `GameHttpServer` (`8080`) with CORS headers (`Access-Control-Allow-*`, `OPTIONS` preflight, and JSON fallback for unknown `/api/*` paths).
- **NFR-MAINT-1:** Layered packages with `GameRulesEngine` isolated from web/storage imports; backend and frontend test suites plus CI on every PR.
