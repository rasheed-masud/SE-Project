# Day 5 — Moves, Restart & Pending Board Lock

## Objective
Hook `submitMove` and `restartGame` with full state re-rendering (including PvAI AI auto-moves) and disable the board/controls while API requests are in flight.

## Delivered Changes
- `frontend/app.js`:
  - Added `syncControlStates()` and `setPendingState(pending)` to disable all 9 `.cell` buttons and action buttons during requests.
  - Added shared `runAction(loadingMessage, requestFn, onSuccess)` helper for uniform pending-state and error handling.
- `frontend/style.css`:
  - Added `.board.board-busy` (`opacity: 0.7; pointer-events: none;`) during in-flight requests.
- `frontend/api.js`:
  - Added `applyMockMove()`, `chooseMockAiMove()`, and `applyMockAiMoveIfNeeded()` so mock mode simulates PvAI auto-moves on create, configure, move, and restart.
- `frontend/README.md`:
  - Documented Day 5 progress.

## Verification
- Verified `PVAI` (`X`), move `(0, 0)` + AI auto-reply `(1, 1)`, and `Restart Game` in both mock mode (`http://localhost:8765/`) and live mode (`http://localhost:8765/?live=1`) with zero console errors.
