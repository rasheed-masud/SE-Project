# Day 3 Documentation — Submit-Move Flow and State-Driven Rendering

| Field | Value |
| --- | --- |
| Day | Day 3 of the Sprint 4 execution plan (D5 Day 3: `I2` reaches `M2`; `I4` continues) |
| Date | 20 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51) |
| Contribution area | Backend submit-move tests/service flow and JSON contract; frontend rendering from game-state JSON |
| Commits | `40842a5` (backend tests), `4635143` (state render), `6ccb8fe` (visual polish); merged via PR #4 (`35b6158`), PR #5 (`2847776`) and PR #6 (`4479e96`) |

## 1. Objective

Make one move travel all the way through the backend contract and render the returned state in the
UI. The backend side verified `GameService.submitMove()` with tests; the frontend side stopped
using hard-coded screen values and began rendering every visual element from the game-state JSON,
including the winner and winning line. This completes the backend side of D5 `I2` (`M2`, core Game
Engine API available for the Frontend) and advances `I4` (frontend on mock API).

## 2. Requirements covered (D2 → D3 traceability)

| D2 user requirement | D3 system requirement | Day 3 treatment |
| --- | --- | --- |
| `REQ-GAME-3` Click a cell | `REQ-GAME-3.1` / `3.1a` | Session load, validate, place mark, evaluate, pass turn, return state |
| `REQ-GAME-3` (PvAI) | `REQ-GAME-3.1b`, `REQ-GAME-6.1` | AI reply in the same `submitMove` response |
| `REQ-GAME-5` Detect result | `REQ-GAME-3.1c`, `REQ-GAME-5.1` | Finished turn is frozen, winner/winning line returned, no later moves |
| `REQ-GAME-2`, `REQ-GAME-5` | `REQ-GAME-5.2` | `Scoreboard` recorded once per finished game via `recordResultOnce` |
| `REQ-GAME-4` Reject moves | `REQ-GAME-4.1` | Finished game, wrong turn, out-of-range and occupied-cell errors |
| `REQ-ADMIN-1` Server state | `REQ-ADMIN-1.1` | Authoritative board and turn live in `GameSession`; client sends no board |
| `REQ-ADMIN-2` Errors | `REQ-ADMIN-2.1` | Structured error JSON with code, status and message |

D3 requires each move to be applied as one atomic operation (`REQ-GAME-3.1`); `GameService`
methods are `synchronized`, so requests for a session are serialized.

## 3. Backend implementation details

`GameService.submitMove(sessionId, symbol, row, col)` follows the D3 `REQ-GAME-3.1a` flow:

1. Load the session through `getExisting`; missing/blank ids raise `GAME_NOT_FOUND`
   (`REQ-GAME-3.1/EXCEPTION 2`).
2. Reject missing fields as `MALFORMED_REQUEST` and unknown symbols as `INVALID_SYMBOL`.
3. `GameRulesEngine.validateMove` checks finished state, turn, coordinate range and occupancy
   (`REQ-GAME-4.1`).
4. `Board.set` places the mark, then `evaluateBoard` returns status, winner and winning line
   (`REQ-GAME-5.1`).
5. For a finished game (`3.1c`), `recordResultOnce` updates `Scoreboard` exactly once
   (`REQ-GAME-5.2`); the turn is frozen. Otherwise `currentTurn` switches via `Symbol.other()`.
6. In `PVAI` (`3.1b`), if the next player `isComputer()`, `playAiMove` runs the minimax reply in
   the same request (`REQ-GAME-6.1`), with a first-empty-cell fallback (`EXCEPTION 1`).
7. `SessionStore.save` refreshes the activity timestamp and the updated session is returned.

`JsonUtil.gameStateJson` serializes the full shared shape (success, sessionId, mode, status,
currentTurn, board, players, winner, winningLine, scoreboard); `JsonUtil.errorJson` serializes
`{ success:false, error:{ code, status, message } }` as required by `REQ-ADMIN-2.1`.

### `src/tictactoe/test/Day3Test.java`

* `testSubmitMove()` — X at (0,0) switches turn to O; O at (1,1) switches turn to X.
* `testInvalidMoves()` — `NOT_YOUR_TURN`, `CELL_OCCUPIED` and `GAME_NOT_FOUND`.
* `testWinBySubmitMove()` — X wins the top row, winner is X, `xWins == 1`, and a later move
  returns `GAME_ALREADY_FINISHED`.

## 4. Frontend implementation details

* `updateScreen(gameState)` sets session id, button enablement, mode label, player labels,
  status, turn, winner, scoreboard and all nine cells from the response.
* Board cells receive `symbol-x` / `symbol-o` classes and `winning-cell` highlights from `winningLine`.
* `isCellDisabled(row, col)` blocks occupied cells, finished games and AI-controlled turns.
* `handleCellClick` derives the symbol from `currentTurn`, guards against duplicate requests with
  `isRequestPending`, calls `submitMove(...)` and re-renders the response.
* `showError` displays the backend `error.message` (`REQ-ADMIN-2.1`); invalid clicks show a local message.
* Mock `submitMove` mirrors backend behaviour: validation, turn switching, winner/draw detection,
  scoreboard updates and the same JSON shape.
* `style.css` was polished for clearer turn, winner and board feedback.

Example response after X plays (0,0):

```json
{
  "success": true,
  "sessionId": "...",
  "mode": "PVP",
  "status": "IN_PROGRESS",
  "currentTurn": "O",
  "board": [["X", "", ""], ["", "", ""], ["", "", ""]],
  "winner": null,
  "winningLine": null,
  "scoreboard": { "xWins": 0, "oWins": 0, "draws": 0, "finishedGames": 0 }
}
```

## 5. Deliverable and guidance compliance

* D1 Definition of Done: implemented, reviewed via PR #4–#6, tested by a repeatable command,
  compatible with the Day 1 contract and documented in `frontend/README.md`.
* D4: tests run before merging address the "rules/AI defect" and "regression" risks.
* D5: `I2` reaches `M2` at the end of Day 3; the frontend is still on the mock contract (`I4`).
* D6: `Day3Test` is a white-box service test. `REQ-GAME-3.1/EXCEPTION 3` (duplicate request) is
  handled only by serialization plus the UI `isRequestPending` guard; formal black-box Test `3.2`
  (`NFR-ROB-2`) in `I7` must verify the exact error code (see `DELIVERABLE-ALIGNMENT.md`).

## 6. Verification

```bash
find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt
java -cp out tictactoe.test.Day3Test
```

Observed output:

```
All Day 3 tests passed!
```

Frontend check (mock mode): open `frontend/index.html`, click empty cells and confirm the board,
turn, status, winner highlight and scoreboard update from the response; occupied and finished-board
clicks are ignored.

## 7. Outcome and handoff notes

* Complete: submit-move contract, server-side result recording and state-driven rendering.
* Pending for Day 4: wiring Create/Configure/GetState in the UI, exposing the service over HTTP,
  and live-mode session restoration.
* The UI sends `symbol` from `currentTurn`; it does not decide whose turn it is.
