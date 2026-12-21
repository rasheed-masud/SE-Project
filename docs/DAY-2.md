# Day 2 Documentation — Session/Rules Verification and Mock UI Shell

| Field | Value |
| --- | --- |
| Day | Day 2 of the Sprint 4 execution plan (D5 Day 2: `I2`, `I4` in progress) |
| Date | 20 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51) |
| Contribution area | Backend tests for store and rules; frontend UI shell driven by mock data |
| Commits | `ebbc5b8` (backend tests), `798a0c0` (UI shell); merged via PR #2 (`3e53d69`) and PR #3 (`5d852d5`) |

## 1. Objective

Prove that the Day 1 foundations behave correctly and turn the static page into a complete UI
shell. Backend work added a small dependency-free test program for `SessionStore` and
`GameRulesEngine`; frontend work completed the whole screen layout using the mock responses agreed
in the Day 1 contract. This continues D5 `I2` (core engine and API, Days 2–3) and `I4` (frontend UI
on mock API, Days 2–4).

## 2. Requirements covered (D2 → D3 traceability)

| D2 user requirement | D3 system requirement | Day 2 treatment |
| --- | --- | --- |
| `REQ-GAME-1` Select mode | `REQ-GAME-1.1` | Mode selector `PVP`/`PVAI` in the UI shell |
| `REQ-GAME-2` Names/symbols | `REQ-GAME-2.1` | Player/symbol form; Player 2 field hidden in PvAI |
| `REQ-GAME-4` Reject invalid moves | `REQ-GAME-4.1` | `CELL_OCCUPIED`, `NOT_YOUR_TURN`, `CELL_OUT_OF_RANGE` tested |
| `REQ-GAME-5` Win/draw detection | `REQ-GAME-5.1` | Top-row win and full-board draw tested |
| `REQ-ADMIN-2` Descriptive errors | `REQ-ADMIN-2.1` | Error codes checked through `GameException.getCode()` |

## 3. Work completed

### Backend: `src/tictactoe/test/Day2Test.java`

A plain Java `main` test harness (no JUnit dependency) with three suites:

1. `testSessionStore()` — save a session, assert `size() == 1`, load by id, delete, then assert
   the session is gone.
2. `testMoveValidation()` — a valid X move, then `CELL_OCCUPIED`, `NOT_YOUR_TURN` and
   `CELL_OUT_OF_RANGE` error cases from `REQ-GAME-4.1`.
3. `testWinAndDraw()` — X wins on the top row (`X_WON`, winner `X`) and a full no-line board
   evaluates to `DRAW` with no winner (`REQ-GAME-5.1`).

Failures raise `AssertionError` through `check()`; expected `GameException` codes are verified
through `expectError()`.

### Frontend: UI shell (`I4`)

* `frontend/index.html` — setup panel (mode, names, symbol), status panel (mode, players,
  status, turn, winner, session, refresh), 3×3 board panel with restart, scoreboard panel
  (X wins, O wins, draws, games played) and message panel.
* `frontend/app.js` — element references, `formatStatus`, `togglePlayer2Input`, `updateScreen`
  and command handlers; startup renders a mock game so the complete UI is immediately visible.
* `frontend/style.css` — layout, panels, grid, X/O colours, hidden state and disabled-button state.
* `frontend/api.js` — mock `createGame` fixed so `players.X` / `players.O` (including
  `isComputer`) match `JsonUtil.gameStateJson`, including when Player 1 selects `O` in PvAI.
* `frontend/README.md` — Day 1 and Day 2 notes.

## 4. Deliverable and guidance compliance

* D1 Definition of Done: the features are implemented, reviewed through PR #2/#3, tested with a
  repeatable command, compatible with the frozen contract and reflected in `frontend/README.md`.
* D4: writing the rules tests before merging mitigates the "undiscovered rules defect" and
  "too few/late tests" hazards; PR review provides the agreed second reviewer.
* D5: `I4` progresses against the mock from `I1`; `I2` remains on track for `M2` (end of Day 3).
* D6: `Day2Test` is a white-box Java harness, not one of the seven black-box NFR tests. It gives
  partial evidence toward Test `3.6` (`NFR-ACC-1`), but the required exhaustive 5,478-position
  check is not performed here; formal tests belong to `I7` (`M5`).

## 5. Verification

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

## 6. Outcome and handoff notes

* Complete: store/rules behaviour confirmed by tests; full mock UI shell available for review.
* Still mock-only: clicks and buttons do not yet drive a submit-move response; no real backend
  endpoint is running.
* Test style is intentionally simple (`main` + assertions) so it runs with plain `javac`/`java`
  on every teammate's machine.
* Not yet checked: D6 Tests `3.1`–`3.7`, D5 `M2`/`M3` are still open at the end of Day 2.
