# Frontend (Day 1)

This is a very simple frontend for the Tic-Tac-Toe SE project.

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

## How to run (simple)
1. **Mock mode:** Open `frontend/index.html` in a browser (or serve `frontend/`).
2. **Live backend mode:**
   ```bash
   find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt
   java -cp out tictactoe.api.GameHttpServer 8080
   python3 -m http.server 8765 --directory frontend
   ```
   Then open `http://localhost:8765/?live=1` (or set `USE_MOCK_DATA = false` in `frontend/api.js`).

## API contract (from backend)
- `POST /api/createGame`
- `POST /api/configurePlayers`
- `POST /api/submitMove`
- `POST /api/getState`
- `POST /api/restartGame`

When backend is ready, set in `api.js`:
- `USE_MOCK_DATA = false`
- `API_BASE_URL = "http://localhost:8080"` (or your backend URL)
