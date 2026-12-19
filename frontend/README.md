# Frontend (Day 1)

This is a very simple frontend for the Tic-Tac-Toe SE project.

## Day 1 (done)
- Created `frontend/` folder
- Added basic HTML page (`index.html`)
- Added simple CSS (`style.css`)
- Added mock data (`mock-data.js`)
- Added API client (`api.js`) with `USE_MOCK_DATA = true`
- Added simple app script (`app.js`)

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
