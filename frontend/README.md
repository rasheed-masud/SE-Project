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

## How to run (simple)
1. Open `frontend/index.html` in a browser.
2. Click **Create Game**.
3. The page will show mock game data.

## API contract (from backend)
- `POST /api/createGame`
- `POST /api/configurePlayers`
- `POST /api/submitMove`
- `POST /api/getState`
- `POST /api/restartGame`

When backend is ready, set in `api.js`:
- `USE_MOCK_DATA = false`
- `API_BASE_URL = "http://localhost:8080"` (or your backend URL)
