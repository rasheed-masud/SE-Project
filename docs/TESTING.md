# Testing & Verification

## 1. Automated Backend Unit Tests
Compile and run `Day2Test` and `Day3Test`:
```bash
mkdir -p out
find src -name "*.java" > /tmp/sources.txt
javac -d out @/tmp/sources.txt
java -cp out tictactoe.test.Day2Test
java -cp out tictactoe.test.Day3Test
```
Both suites verify `SessionStore`, `GameRulesEngine`, `GameService` (`createGame`, `configurePlayers`, `submitMove`, `getState`, `restart`), error codes, and `JsonUtil`.

## 2. Live HTTP API Verification
With `GameHttpServer` running on port `8080`, all 5 endpoints were verified:
- `POST /api/createGame` (`PVP` and `PVAI` with human `X` and `O`)
- `POST /api/configurePlayers` (valid updates before first move; `409 GAME_ALREADY_STARTED` after a move)
- `POST /api/submitMove` (turn advancement, win/draw evaluation, AI auto-reply)
- `POST /api/getState` (session retrieval)
- `POST /api/restartGame` (board reset while preserving `scoreboard` and `players`)

## 3. End-to-End Frontend + Backend Suite (Day 7)
Verified in browser at `http://localhost:8765/?live=1` against `GameHttpServer` (`http://localhost:8080`) with zero console or network errors:
1. **PvP Win:** Top-row win (`Alice` `X` vs `Bob` `O`), `.winning-cell` highlight, `Winner: Alice (X)`, `X Wins: 1`, `Games Played: 1`.
2. **Restart Keeps Scoreboard:** Board cleared while preserving `X Wins: 1`, `Games Played: 1`.
3. **PvP Draw:** Full 9-cell draw, `Status: Draw!`, `Winner: -`, `Draws: 1`, `Games Played: 2`.
4. **Refresh via `getState` & Page Reload:** `Refresh State` synced cleanly, and reloading the tab restored the active session and `Games Played: 2` via `localStorage`.
5. **PvAI (human `X`):** Human move `(0, 0)` triggered Computer `O` auto-reply at `(1, 1)`.
6. **PvAI (human `O`):** Game creation automatically triggered Computer `X` opening move at `(0, 0)`, and human `(0, 1)` triggered Computer `X` auto-reply at `(1, 0)`.
7. **Error & Mobile Checks (Day 6):** Verified `INVALID_NAME`, `GAME_ALREADY_STARTED` (`.message-error` red banner), and `375x812` mobile responsiveness with zero horizontal overflow.

## 4. Deliverable D6 NFR Alignment
- **NFR-USAB-1:** Plain-English error messages in `ErrorCode` rendered with error code + message in `#messageText`.
- **NFR-ROB-2:** `synchronized` `GameService` methods + frontend `setPendingState()` board/button lock during requests.
- **NFR-PORT-2:** Separate frontend origin (`8765`) calling `GameHttpServer` (`8080`) with CORS headers (`Access-Control-Allow-*` and `OPTIONS` preflight).
- **NFR-MAINT-1:** Layered packages with `GameRulesEngine` isolated from web/storage imports.
