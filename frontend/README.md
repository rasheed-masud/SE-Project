# Frontend

Static, zero-dependency game client for the Tic-Tac-Toe SE project. It runs in two
modes: **offline mock mode** (`api.js` emulates the backend in the browser) and
**live mode** against the Java API (`?live=1`).

The day-by-day entries below are kept as a development log. Where an early entry
describes a button or layout that a later pass removed, the **Final game UI &
polish** section is the current behavior.

## Day 1 (done)
- Created `frontend/` folder
- Added basic HTML page (`index.html`)
- Added simple CSS (`style.css`)
- Added mock data (`mock-data.js`)
- Added API client (`api.js`) with `USE_MOCK_DATA = true`
- Added simple app script (`app.js`)

## Day 2 (done)
- Completed UI shell with mode select (PvP/PvAI), player/symbol form, 3x3 board, status/turn, players, scoreboard (`xWins`, `oWins`, `draws`, `finishedGames`), and restart button
- Hid Player 2 Name input automatically when PvAI mode is selected
- Added simple X/O colors and disabled state for Restart button before a game starts
- Fixed mock `createGame` response in `api.js` so `players.X` and `players.O` (including `isComputer`) match backend `JsonUtil.gameStateJson` when Player 1 picks `O`
- Loaded mock data on startup so the full UI shell is visible immediately

## Day 3 (done)
- Board, status, turn, winner and winning line are rendered from the game-state JSON
- Clicking an empty cell sends `submitMove(sessionId, symbol, row, col)` and re-renders the response
- Occupied cells, finished games and AI turns are disabled in the UI
- Mock `submitMove` returns the same JSON shape as backend `JsonUtil.gameStateJson`

## Day 4 (done)
- Hooked **Configure Players** (`configurePlayers`) and **Refresh State** (`getGameState`) in the UI
- Added `Winner` display and `(AI)` indicator alongside session, mode, players, turn, and scoreboard
- Added `localStorage` session persistence when running against the live backend (`?live=1` or `USE_MOCK_DATA = false`)
- Updated mock `configurePlayers` and `createGame` in `api.js` to match backend validation (`GAME_ALREADY_STARTED`, duplicate names)
- Added `src/tictactoe/api/GameHttpServer.java` so the Java backend can serve the `/api/*` endpoints on `http://localhost:8080`

## Day 5 (done)
- Hooked `submitMove` and `restartGame` with full state re-rendering (including PvAI AI auto-move responses)
- Added `setPendingState()` / `.board-busy` to disable board cells and action buttons while API requests are in flight
- Added PvAI AI auto-move simulation in `api.js` mock mode so PvAI works both offline and against `GameHttpServer`

## Day 6 (done)
- Added distinct `.message-error` styling and `aria-live="polite"` on `#messageText`, displaying backend error codes and messages (`Error [CODE]: ...`)
- Cleared stale `localStorage` session IDs on `GAME_NOT_FOUND` and handled network/startup restore failures gracefully
- Aligned mock `INVALID_NAME` validation in `api.js` with backend `GameService.validateName()` rules
- Improved mobile (`<= 500px`) responsiveness for full-width inputs and stacked action buttons

## Day 7 (done)
- Ran full E2E integration tests against the live Java backend (`tictactoe.api.GameHttpServer` on port `8080`):
  - PvP win flow (`X Won!`, `Winner` label, `.winning-cell` highlight, scoreboard increment)
  - `Restart Game` preserving scoreboard (`X Wins`, `Games Played`)
  - PvP draw flow (`Draw!`, `Draws` + `Games Played` increment)
  - `Refresh State` (`getGameState`) and page-reload session restoration via `localStorage`
  - PvAI with human as `X` (AI auto-reply) and human as `O` (AI auto-opening move + auto-reply)

## Hardening & testing pass
- Mock AI (`api.js`) now mirrors the backend `AIOpponent` exactly: immediate win, immediate block, then minimax with the same depth scoring and tie-breaking (accelerated with alpha-beta pruning and in-place make/unmake so replies are instant).
- Mock validation now matches backend error codes/messages (`INVALID_MODE`, `INVALID_SYMBOL`, `INVALID_NAME`, `MALFORMED_REQUEST`, `NOT_YOUR_TURN`, `CELL_OCCUPIED`, `CELL_OUT_OF_RANGE`, `GAME_ALREADY_FINISHED`, `GAME_ALREADY_STARTED`, `GAME_NOT_FOUND`, `UNSUPPORTED_OPERATION`) and session-id handling.
- Live requests use `AbortController` with a 10-second timeout; aborted requests surface `TIMEOUT` with a readable message instead of leaving the UI locked.
- Accessibility/UX: cell `aria-label`s include the current symbol or "empty"; status/turn/winner are inside a polite live region; the winner/turn banner is announced through `#srStatus`. (The final UI redesign removed the on-screen session ID and its tooltip, and the scoreboard now shows plain `wins` / `draws` counters next to each player card rather than labels that repeat player names.)
- Added `frontend/tests/mock-api.test.js` (Node built-in test runner): validation, PvAI flows, error codes, scoreboard/restart behavior, mock AI parity and "never loses" exhaustive search, and live-mode timeout/network error handling.

## Final game UI & polish (current)
- Replaced the dashboard/status-panel layout with a real game flow: **setup screen -> game screen -> victory/draw modal**, with a glass-style 3x3 board, animated marks, active-turn player cards, live scoreboard, and gold winning-line highlight.
- Added **Web Audio sound effects** (`sounds.js`): clicks, X/O placement, AI reply, game start, win fanfare, draw, and error sounds; no external audio files. The top-right speaker button toggles sound and remembers the choice in `localStorage`.
- Removed the in-game **Configure Players** and **Refresh State** buttons (the backend `configurePlayers` route remains for API clients/tests). Changing players/mode is handled by **Change Mode / Players** / **New Game** returning to the setup screen; **Restart Round** / **Play Again** start a new round with the same players and scoreboard.
- Live-mode reload restores the saved session directly into the game screen; errors and notices appear as compact toast messages.
- `api.js` supports deployment configuration via `window.TTT_API_BASE_URL` or the `?live=1&api=https://your-backend` query parameter.
- Tests: `mock-api.test.js` (mock API parity + deployment URL config) and `sounds.test.js` (sound synthesis + mute persistence).

## How to run (simple)
1. **Mock mode:** Open `frontend/index.html` in a browser, or serve `frontend/` with `node scripts/serve-frontend.js` and open `http://localhost:8765/`. Choose a mode on the setup screen and click **Start Game**.
2. **Live backend mode:**
   - Start the API: `.\scripts\run-backend.ps1` (Windows) or `./scripts/run-backend.sh` (Linux/macOS); or compile manually and run `java -cp out tictactoe.api.GameHttpServer 8080`.
   - Serve the frontend: `node scripts/serve-frontend.js` (or `python -m http.server 8765 --directory frontend`).
   - Open `http://localhost:8765/?live=1` (or set `USE_MOCK_DATA = false` in `frontend/api.js`; for a hosted backend add `&api=https://your-backend`).
3. **Run frontend tests:** `node --test frontend/tests/mock-api.test.js frontend/tests/sounds.test.js` (Node 18+).
4. **How to play:** see the step-by-step "How to Play (after starting up)" section in the [root README](../README.md). Deployment steps are in the "Deployment & Publishing" section there too.

## API contract (from backend)
- `POST /api/createGame`
- `POST /api/configurePlayers`
- `POST /api/submitMove`
- `POST /api/getState`
- `POST /api/restartGame`
- `GET /health`

When backend is ready, use `?live=1` (optionally `&api=https://your-backend`) or set in `api.js`:
- `USE_MOCK_DATA = false`
- `API_BASE_URL = "http://localhost:8080"` (or your backend URL)

The backend `configurePlayers` endpoint is still part of the API contract even though the game screen no longer shows a Configure Players button.
