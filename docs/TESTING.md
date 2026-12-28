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

## 2. Frontend Tests (Node)

`frontend/tests/mock-api.test.js` uses Node's built-in test runner (`node --test`) to load `mock-data.js` and `api.js` in a sandbox and verify:

- `createGame` validation (mode, symbol, name rules, duplicate names, non-string fields) and player/symbol swapping
- PvAI first-move behavior for human `X` and human `O`, including ignoring any supplied `player2Name` in PvAI
- `submitMove` legality and exact error codes (`NOT_YOUR_TURN`, `CELL_OCCUPIED`, `CELL_OUT_OF_RANGE`, `MALFORMED_REQUEST`, `GAME_NOT_FOUND`, `GAME_ALREADY_FINISHED`)
- `restartGame`, `getState`, and `configurePlayers` state preservation and errors
- Scoreboard tracking for wins and draws across restarts
- Mock AI move choices matching the Java backend and never losing (exhaustive search)
- Live-mode error handling for timeouts (`TIMEOUT`, 10 s `AbortController`), network failures (`NETWORK_ERROR`), and invalid JSON (`BAD_RESPONSE`)
- Deployment API URL configuration via `window.TTT_API_BASE_URL` and `?live=1&api=...`

`frontend/tests/sounds.test.js` loads `sounds.js` with a fake AudioContext/localStorage and verifies sound effects create oscillators, mute/unmute is persisted, muted play is silent, and missing audio support fails gracefully.

```bash
node --test frontend/tests/mock-api.test.js frontend/tests/sounds.test.js
```

## 3. Live HTTP API Verification

With `GameHttpServer` running on port `8080`, all endpoints are covered by `HttpApiTest` and were also verified manually:
- `POST /api/createGame` (`PVP` and `PVAI` with human `X` and `O`)
- `POST /api/configurePlayers` (valid updates before first move; `409 GAME_ALREADY_STARTED` after a move)
- `POST /api/submitMove` (turn advancement, win/draw evaluation, AI auto-reply)
- `POST /api/getState` (session retrieval)
- `POST /api/restartGame` (board reset while preserving `scoreboard` and `players`)
- `GET /health` (readiness check)

## 4. End-to-End Frontend + Backend Suite

Verified in browser at `http://localhost:8765/?live=1` against `GameHttpServer` (`http://localhost:8080`) and in offline mock mode at `http://localhost:8765/` with zero console errors:

1. **Setup Screen:** choose Friends vs Computer, names, mark (X/O), Start Game creates a live session and swaps to the game screen.
2. **PvP Win:** top-row win highlights three `.winning-cell`s, shows the result modal (`<Name> Wins!`), updates player wins and Games count, and focuses **Play Again**.
3. **Play Again / Restart Round:** board clears while mode, players, and scoreboard are preserved; AI auto-opens again if it plays `X`.
4. **PvP Draw:** full 9-cell draw shows the draw modal and increments Draws + Games.
5. **Page Reload (live):** reloading restores the active session and scoreboard from `localStorage` + `/api/getState`; mock mode writes no session ID to `localStorage`.
6. **PvAI (human `X`):** human move triggers Computer `O` auto-reply.
7. **PvAI (human `O`):** creation automatically applies Computer `X` opening move `(0, 0)` and human moves trigger AI replies; a leftover invalid Player 2 name is ignored.
8. **Change Mode / Players / New Game:** returns to setup pre-filled with current settings; starting again creates a fresh session.
9. **Sound & Errors:** sound toggle updates icon/`aria-pressed` and persists, invalid names show a red toast without leaving the setup screen, and layout fits an 800x606 viewport without cut-off controls.

## 5. Continuous Integration

`.github/workflows/ci.yml` runs on every push to `main`, every pull request, and on manual dispatch:

- **backend job:** JDK 21, compiles all sources with `-Xlint:all`, runs `tictactoe.test.AllTests`
- **frontend job:** Node.js 22, runs `node --test frontend/tests/mock-api.test.js frontend/tests/sounds.test.js`

## 6. Deliverable D6 NFR Alignment
- **NFR-USAB-1:** Plain-English error messages in `ErrorCode` rendered as readable toast notifications; request timeout surfaces a readable timeout message instead of locking the UI.
- **NFR-ROB-2:** `synchronized` `GameService` methods + frontend pending-state lock on board/buttons during requests; request body size limit (16 KB), JSON nesting depth limit (64), and JSON `500 INTERNAL_ERROR` fallback for unexpected exceptions.
- **NFR-PORT-2:** Separate frontend origin (`8765`) calling `GameHttpServer` (`8080`) with CORS headers (`Access-Control-Allow-*`, `OPTIONS` preflight, and JSON fallback for unknown `/api/*` paths); deployable via `Dockerfile`/`render.yaml` with configurable API URL.
- **NFR-MAINT-1:** Layered packages with `GameRulesEngine` isolated from web/storage imports; backend and frontend test suites plus CI on every PR.
