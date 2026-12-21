# Day 3 Documentation — Submit-Move Flow and State-Driven Rendering

| Field | Value |
| --- | --- |
| Day | Day 3 of the Sprint 4 execution plan |
| Date | 20 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51) |
| Contribution area | Backend submit-move tests/service flow and JSON contract; frontend rendering from game-state JSON |
| Commits | `40842a5` (backend tests), `4635143` (state render), `6ccb8fe` (visual polish); merged via PR #4 (`35b6158`), PR #5 (`2847776`) and PR #6 (`4479e96`) |

## 1. Objective

Make one move travel all the way through the backend contract and render the returned state in
the UI. The backend side verified `GameService.submitMove()` with tests; the frontend side stopped
using hard-coded screen values and began rendering every visual element from the game-state JSON,
including the winner and winning line.

## 2. Requirements covered

* `REQ-GAME-3` / `REQ-GAME-3.1` — clicking an empty cell submits a move during the player's turn.
* `REQ-GAME-4` — occupied cells, out-of-turn symbols and missing sessions are rejected.
* `REQ-GAME-5` — win/draw state is returned by the service and displayed.
* `REQ-GAME-6.1` — AI reply is produced in the same `submitMove` response for PvAI.
* `REQ-ADMIN-1` / `REQ-ADMIN-2` — server-side validation and descriptive error responses.

## 3. Backend implementation details

`GameService.submitMove(sessionId, symbol, row, col)` follows this sequence:

1. Load the session through `getExisting`; missing/blank ids raise `GAME_NOT_FOUND`.
2. Reject missing fields as `MALFORMED_REQUEST` and unknown symbols as `INVALID_SYMBOL`.
3. `GameRulesEngine.validateMove` checks finished state, turn, coordinate range and occupancy.
4. `Board.set` places the mark, then `evaluateBoard` returns status, winner and winning line.
5. For a finished game, `recordResultOnce` updates `Scoreboard` exactly once; the turn is frozen.
   Otherwise `currentTurn` switches via `Symbol.other()`.
6. In `PVAI`, if the next player `isComputer()`, `playAiMove` runs the minimax reply in the same
   request (with a first-empty-cell fallback if the AI move is rejected).
7. `SessionStore.save` refreshes the activity timestamp and the updated session is returned.

`JsonUtil.gameStateJson` serializes the full shared shape (success, sessionId, mode, status,
currentTurn, board, players, winner, winningLine, scoreboard); `JsonUtil.errorJson` serializes
`{ success:false, error:{ code, status, message } }`.

### `src/tictactoe/test/Day3Test.java`

* `testSubmitMove()` — X at (0,0) switches turn to O; O at (1,1) switches turn to X.
* `testInvalidMoves()` — `NOT_YOUR_TURN`, `CELL_OCCUPIED` and `GAME_NOT_FOUND`.
* `testWinBySubmitMove()` — X wins the top row, winner is X, `xWins == 1`, and a later move
  returns `GAME_ALREADY_FINISHED`.

## 4. Frontend implementation details

* `updateScreen(gameState)` sets session id, button enablement, mode label, player labels,
  status, turn, winner, scoreboard and all nine cells from the response.
* Board cells receive `symbol-x` / `symbol-o` classes and `winning-cell` highlights from
  `winningLine`.
* `isCellDisabled(row, col)` blocks occupied cells, finished games and AI-controlled turns.
* `handleCellClick` derives the symbol from `currentTurn`, guards against duplicate requests with
  `isRequestPending`, calls `submitMove(...)` and re-renders the response.
* `showError` displays the backend `error.message`; invalid clicks show a local message.
* Mock `submitMove` now mirrors backend behaviour: validation, turn switching, winner/draw
  detection, scoreboard updates and the same JSON shape.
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

## 5. Verification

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

## 6. Outcome and handoff notes

* Complete: submit-move contract, server-side result recording and state-driven rendering.
* Pending for Day 4: wiring Create/Configure/GetState in the UI, exposing the service over HTTP,
  and live-mode session restoration.
* The UI sends `symbol` from `currentTurn`; it does not decide whose turn it is.
