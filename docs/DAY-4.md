# Day 4 Documentation — Configure/Refresh Wiring, HTTP Server and AI Fix

| Field | Value |
| --- | --- |
| Day | Day 4 of the Sprint 4 execution plan (D5 Day 4: `I3`/`I5` in progress, `I4` reaches `M3`, other task `O3`: mid-sprint meeting) |
| Date | 21 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51) |
| Contribution area | Frontend game-flow integration, live session persistence, HTTP API server, AI move selection fix |
| Commits | `299a0c3`; merged via PR #8 (`e191aa4`) |

## 1. Objective

Connect the setup/refresh operations in the UI and make the backend reachable over HTTP so the
frontend can switch from mock data to the real service. This completes the Day 4 item of
`PROJECT_EXECUTION_PLAN.md` ("Hook Create/Configure/GetState; show session/player names/symbols/
scoreboard") and the D5 `I4` milestone `M3` (frontend completed against the mock API). It is an
**early partial implementation of `I6`**: D5 schedules `I6` on Days 5–6 with milestone `M4` at the
end of Day 6, so full frontend–backend connection and E2E verification remain open.

## 2. Requirements covered (D2 → D3 traceability)

| D2 user requirement | D3 system requirement | Day 4 treatment |
| --- | --- | --- |
| `REQ-GAME-2` Names/symbols | `REQ-GAME-2.1` | Configure Players wired; `GAME_ALREADY_STARTED` and duplicate-name validation mirrored in mock |
| `REQ-GAME-6` AI opponent | `REQ-GAME-6.1`, `6.1b` | Blocking branch fixed; AI-first and AI-reply behaviour preserved |
| `REQ-GAME-5` Scoreboard | `REQ-GAME-5.2` | Scoreboard shown and kept across configure/refresh/restart responses |
| `REQ-ADMIN-1` Server state | `REQ-ADMIN-1.1`, `1.1a` | `getState` wired; saved `sessionId` restores state after page reload |
| `REQ-ADMIN-2` Errors | `REQ-ADMIN-2.1`, `2.1a` | All five endpoints return the structured success/error JSON shape |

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
  `Access-Control-Allow-Headers: Content-Type`. This is development-wide access; D6 Test `3.5`
  (`NFR-PORT-2`) still requires verification against configured origins.

### `src/tictactoe/ai/AIOpponent.java` (fix)

The "block opponent win" branch previously evaluated a copied board with
`rules.evaluateBoard(...)`. It now uses a dedicated `hasThreeInARow(copy, opponent)` helper that
checks the eight winning lines directly. This avoids relying on full board-state validation during
a hypothetical AI placement and makes the `REQ-GAME-6.1` step (c) blocking rule explicit and local.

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
`error.code = GAME_ALREADY_STARTED` (`REQ-ADMIN-2.1`, D3 Table 1).

## 6. Deliverable and guidance compliance

* D1 Definition of Done: implemented, reviewed through PR #8, tested with compile plus the Day 2
  and Day 3 harnesses, compatible with the frozen contract and documented in `frontend/README.md`.
* D4: contract-first development and updating `frontend/README.md` in the same change mitigate the
  integration-drift and documentation-drift risks.
* D5: `I4` reaches `M3` (end of Day 4); `I6` is started early but `M4` (end of Day 6) is not claimed.
* D6: CORS support provides the mechanism for Test `3.5` (`NFR-PORT-2`), which Roll 51 owns;
  the formal browser-based test is still pending. Error messages remain under the 150-character
  limit of Test `3.1` (`NFR-USAB-1`). Tests `3.2`, `3.3`, `3.4`, `3.6` and `3.7` remain pending.
* Process: work was committed on a branch and merged by PR, not pushed directly to `main`.

## 7. Verification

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

## 8. Outcome and handoff notes

* Complete: live HTTP API for all five operations; Configure/Refresh wired; session restored after
  refresh; AI blocking logic simplified.
* Development-only limits: CORS allows every origin, sessions are in-memory with a 60-minute TTL,
  and sessions are lost when the server restarts.
* Remaining: D5 `I5`/`I6` verification (Days 5–6), `I7` black-box tests including D6 Tests `3.1`–`3.7`
  (Day 6, `M5`), `I8` E2E tests and release candidate (Days 7–8, `M6`), and `O4` DF documentation
  and repository update (Days 7–8).
