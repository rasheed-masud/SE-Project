# Day 4 Documentation — Configure/Refresh Wiring, HTTP Server and AI Fix

| Field | Value |
| --- | --- |
| Day | Day 4 of the Sprint 4 execution plan |
| Date | 21 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51) |
| Contribution area | Frontend game-flow integration, live session persistence, HTTP API server, AI move selection fix |
| Commits | `299a0c3`; merged via PR #8 (`e191aa4`) |

## 1. Objective

Connect the remaining setup/refresh operations in the UI and make the backend reachable over
HTTP so the frontend can switch from mock data to the real service. This completes the Day 4 item
of the execution plan ("Hook Create/Configure/GetState; show session/player names/symbols/
scoreboard") and the D5 task `I6` for those operations.

## 2. Requirements covered

* `REQ-GAME-2` — Configure Players can change names/symbols before any move is made.
* `REQ-GAME-6.1` — AI opponent selection corrected and AI first move handled consistently.
* `REQ-ADMIN-1` / `REQ-ADMIN-2` — all five operations exposed through one JSON API with
  uniform error responses.
* D5 `I6` — mock API replaced by the real API in live mode; CORS enabled for a separately served frontend.

## 3. Backend changes

### `src/tictactoe/api/GameHttpServer.java` (new)

* Uses `com.sun.net.httpserver.HttpServer` on port `8080` by default (optional command-line port).
* Registers five contexts: `/api/createGame`, `/api/configurePlayers`, `/api/submitMove`,
  `/api/getState`, `/api/restartGame`.
* Handles `OPTIONS` preflight with `204`, rejects non-`POST` requests with
  `UNSUPPORTED_OPERATION`, parses JSON through `JsonUtil` and dispatches to `GameService`.
* Returns `200` plus `JsonUtil.gameStateJson(session)` on success; maps `GameException` to its
  `ErrorCode` HTTP status and unexpected runtime failures to `MALFORMED_REQUEST`.
* Adds CORS headers `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, OPTIONS`,
  `Access-Control-Allow-Headers: Content-Type`.

### `src/tictactoe/ai/AIOpponent.java` (fix)

The "block opponent win" branch previously evaluated a copied board with
`rules.evaluateBoard(...)`. It now uses a dedicated `hasThreeInARow(copy, opponent)` helper that
checks the eight winning lines directly. This avoids relying on full board-state validation during
a hypothetical AI placement and makes the blocking rule explicit and local.

## 4. Frontend changes

* `frontend/app.js`
  * `handleConfigurePlayers()` calls `configurePlayers(sessionId, ...)`, re-renders the response
    and reports success or the backend error.
  * `handleRefreshState()` calls `getGameState(sessionId)` and re-syncs the screen.
  * `formatPlayerLabel` adds an `(AI)` suffix for computer players.
  * Winner line shows the named winner and symbol; session id is shown in the status panel.
  * `saveSessionId` / `loadSavedSessionId` use `localStorage` key `ttt_session_id` in live mode;
    on startup a saved session is restored with `getGameState`, otherwise the UI stays ready for a new game.
  * `isRequestPending` guards all handlers against duplicate in-flight requests.
* `frontend/api.js`
  * Live mode is selected with `?live=1` (or `USE_MOCK_DATA = false`); `API_BASE_URL` remains
    `http://localhost:8080`.
  * Mock `configurePlayers` and `createGame` now mirror backend validation
    (`GAME_ALREADY_STARTED`, duplicate/invalid names) and preserve the scoreboard.
  * `NETWORK_ERROR` and `BAD_RESPONSE` error objects keep UI behaviour predictable when no server is running.
* `frontend/index.html` — Configure Players and Refresh State controls are wired into the setup/status panels.
* `frontend/style.css` — styling for the added status/content.
* `frontend/README.md` — both run modes documented.

## 5. API examples

```bash
curl -s -X POST http://localhost:8080/api/createGame \
  -H "Content-Type: application/json" \
  -d '{"mode":"PVP","player1Name":"Alice","player1Symbol":"X","player2Name":"Bob"}'

curl -s -X POST http://localhost:8080/api/submitMove \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"<sessionId>","symbol":"X","row":0,"col":0}'

curl -s -X POST http://localhost:8080/api/getState \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"<sessionId>"}'
```

Error example: configuring players after a move returns HTTP 409 with
`error.code = GAME_ALREADY_STARTED`.

## 6. Verification

```bash
find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt
java -cp out tictactoe.test.Day2Test
java -cp out tictactoe.test.Day3Test
java -cp out tictactoe.api.GameHttpServer 8080
```

Observed output: compilation succeeded and both test programs printed their "All Day 2 tests
passed!" / "All Day 3 tests passed!" messages. The server started with
`Tic-Tac-Toe API server running on http://localhost:8080`.

Manual UI check: open `frontend/index.html` for mock mode; open
`frontend/index.html?live=1` with the server running to exercise Create, Configure, Refresh,
Move and Restart against the real API.

## 7. Outcome and handoff notes

* Complete: live HTTP API for all five operations; Configure/Refresh wired; session restored after
  refresh; AI blocking logic simplified.
* Development-only limits: CORS allows every origin, sessions are in-memory with a 60-minute TTL,
  and sessions are lost when the server restarts.
* Remaining plan items (Days 5–7): full error/polish pass, end-to-end PvP and PvAI verification,
  duplicate-request robustness at API level and final documentation/release update.
