# Day 2 Documentation — Session/Rules Verification and Mock UI Shell

| Field | Value |
| --- | --- |
| Day | Day 2 of the Sprint 4 execution plan |
| Date | 20 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51) |
| Contribution area | Backend tests for store and rules; frontend UI shell driven by mock data |
| Commits | `ebbc5b8` (backend tests), `798a0c0` (UI shell); merged via PR #2 (`3e53d69`) and PR #3 (`5d852d5`) |

## 1. Objective

Prove that the Day 1 foundations behave correctly and turn the static page into a complete UI
shell. Backend work added a small dependency-free test program for `SessionStore` and
`GameRulesEngine`; frontend work completed the whole screen layout using the mock responses
agreed in the Day 1 contract.

## 2. Requirements covered

* `REQ-GAME-1` — mode selector for `PVP` / `PVAI`.
* `REQ-GAME-2` — player names and symbol choice; Player 2 input hidden for PvAI.
* `REQ-GAME-4` — invalid-move rejection rules exercised at engine level.
* `REQ-GAME-5` — win and draw detection exercised at engine level.
* `REQ-ADMIN-2` — validation failures surfaced as structured `ErrorCode` values.
* D5 task `I4` — frontend built against the API mock.

## 3. Work completed

### Backend: `src/tictactoe/test/Day2Test.java`

A plain Java `main` test harness (no JUnit dependency) with three suites:

1. `testSessionStore()` — save a session, assert `size() == 1`, load by id, delete, then assert
   the session is gone.
2. `testMoveValidation()` — a valid X move, then `CELL_OCCUPIED`, `NOT_YOUR_TURN` and
   `CELL_OUT_OF_RANGE` error cases.
3. `testWinAndDraw()` — X wins on the top row (`X_WON`, winner `X`) and a full no-line board
   evaluates to `DRAW` with no winner.

Failures raise `AssertionError` through `check()`; expected `GameException` codes are verified
through `expectError()`.

### Frontend: UI shell

* `frontend/index.html` — setup panel (mode, names, symbol), status panel (mode, players,
  status, turn, winner, session, refresh), 3×3 board panel with restart, scoreboard panel
  (X wins, O wins, draws, games played) and message panel.
* `frontend/app.js` — element references, `formatStatus`, `togglePlayer2Input`, `updateScreen`
  and command handlers; startup renders a mock game so the complete UI is immediately visible.
* `frontend/style.css` — layout, panels, grid, X/O colours, hidden state and disabled-button state.
* `frontend/api.js` — mock `createGame` fixed so `players.X` / `players.O` (including
  `isComputer`) match `JsonUtil.gameStateJson`, including when Player 1 selects `O` in PvAI.
* `frontend/README.md` — Day 1 and Day 2 notes.

## 4. Verification

```bash
find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt
java -cp out tictactoe.test.Day2Test
```

Observed output:

```
All Day 2 tests passed!
```

Frontend check: open `frontend/index.html`; select `PVAI` and confirm the Player 2 name field is
hidden; confirm the board, status, scoreboard and disabled Restart button are rendered from
`MOCK_DATA.createGameResponse`.

## 5. Outcome and handoff notes

* Complete: store/rules behaviour confirmed by tests; full mock UI shell available for review.
* Still mock-only: clicks and buttons do not yet drive a submit-move response; no real backend
  endpoint is running.
* Test style is intentionally simple (`main` + assertions) so it runs with plain `javac`/`java`
  on every teammate's machine.
