# SE-Project - Tic-Tac-Toe (Group 10)

Full-stack **Tic-Tac-Toe** game engine and web frontend built for **Software Engineering (Fall 2026 - Group 10)** following Deliverables D1-D6.

## Team & Roles
- **Muhammad Rasheed Masud (`BSDSF24A053`)** - Group Lead, Team Coordinator & Scrum Master
- **Muhammad Ahmad Qaim (`BSDSF24A051`)** - Backend & Architecture Lead
- **Aqib Abbas (`BSDSF24A035`)** - Team Member
- **Umer Zafar (`BSDSF24A028`)** - Team Member

## Features
- **Player vs Player (`PVP`)** and **Player vs AI (`PVAI`)** modes (human can play as `X` or `O`; minimax AI never loses and auto-plays first when assigned `X`).
- **Session management:** `CreateGame`, `ConfigurePlayers`, `SubmitMove`, `GetGameState`, and `RestartGame` over a JSON-over-HTTP API (`GameHttpServer` on port `8080`), plus a `GET /health` check.
- **Scoreboard & state persistence:** Tracks `xWins`, `oWins`, `draws`, and `finishedGames` across restarts; restores active sessions across browser reloads via `localStorage` + `getState`.
- **Standalone mock mode & live mode:** `frontend/index.html` works offline with `USE_MOCK_DATA = true`, or live against the Java backend via `?live=1`. Mock mode uses the same minimax AI and error codes as the backend.
- **Hardened backend:** unexpected server errors return a JSON `500 INTERNAL_ERROR`, unknown `/api/*` paths return JSON with CORS headers, request bodies are capped at 16 KB, and JSON nesting depth is limited.
- **Polished client:** 10-second request timeout with clear error messages, player names in the scoreboard, screen-reader labels on cells and live status updates.

## Requirements
- **JDK 21 or newer** (`javac` and `java` on `PATH`; developed on JDK 27)
- **Node.js 18 or newer** for the frontend tests and local static server (optional for playing; any static file server works)

## Quick Start

You can play in **live mode** (Java backend + web frontend) or **offline mock mode** (browser only).

### Option A: Live mode (Java backend + frontend)

**Windows (PowerShell):**
```powershell
# Terminal 1 - compile and start the Java API on http://localhost:8080
.\scripts\run-backend.ps1

# Terminal 2 - serve the frontend on http://localhost:8765
node scripts\serve-frontend.js
```

**Linux / macOS (bash):**
```bash
# Terminal 1 - compile and start the Java API on http://localhost:8080
./scripts/run-backend.sh

# Terminal 2 - serve the frontend on http://localhost:8765
node scripts/serve-frontend.js
```

Then open **http://localhost:8765/?live=1** in your browser.

- Backend health check: **http://localhost:8080/health** should show `{"success":true,"status":"ok"}`.
- No Node.js? Serve the frontend with Python instead: `python -m http.server 8765 --directory frontend`, then open the same URL.
- The frontend expects the API at `http://localhost:8080` (set by `API_BASE_URL` at the top of `frontend/api.js`).

### Option B: Offline mock mode (no backend needed)

```powershell
node scripts\serve-frontend.js
```

Then open **http://localhost:8765/** (without `?live=1`). You can also just open `frontend/index.html` directly in a browser.

Mock mode runs entirely in the browser with the same rules, AI, error codes, and screens as the live backend. It opens with a ready sample PvP game (Player 1 vs Player 2), so you can click any cell immediately; click **Create Game** to start your own game.

## How to Play (after starting up)

Once the page is open at **http://localhost:8765/?live=1** (live) or **http://localhost:8765/** (mock), follow these steps:

### 1. Set up a game
In the **Game Setup** panel:
1. **Mode** - choose **Player vs Player (PvP)** or **Player vs AI (PvAI)**.
2. **Player 1 Name** - optional human player name (defaults to `Player 1`). Names must be 1-20 characters using letters, digits, spaces, hyphens, or underscores, and the two players cannot have the same name.
3. **Player 1 Symbol** - choose **X** or **O**. **X always moves first.**
4. **Player 2 Name (PvP only)** - optional second human name (defaults to `Player 2`). This field is hidden in PvAI mode; the opponent is always **Computer (AI)**.
5. Click **Create Game**.

### 2. Make moves on the board
- Click any empty cell on the 3x3 board to place the current player's symbol. In PvP, players take turns clicking their own cells (X first, then O, and so on).
- The **Game Status** panel shows the mode, players, status, whose turn it is, winner, and shortened session ID (hover it to see the full ID).
- In **PvAI** mode:
  - If you are **X**, you move first; the computer (**O**) replies automatically right after each of your moves.
  - If you are **O**, the computer plays **X** first - its opening move is placed automatically when the game starts - and then replies automatically after each of your moves.
  - Cells are briefly disabled while a request is in flight so moves cannot be submitted twice.
- Occupied cells and cells that are not playable on the current turn are disabled.

### 3. Win or draw
- Complete any row, column, or diagonal with your symbol to win. The three winning cells are highlighted in gold, and **Status** changes to `X Won!` or `O Won!` with the winner shown as `Winner: <name> (X|O)`.
- If all 9 cells are filled with no winner, **Status** changes to `Draw!`.
- The **Scoreboard** updates immediately and shows `X Wins (<name>)`, `O Wins (<name>)`, `Draws`, and `Games Played`. The computer appears as `Computer` in PvAI.

### 4. Buttons you can use
- **Restart Game** - clears the board and starts a new round with the same mode and players while keeping the scoreboard. X starts again; in PvAI with the computer as X, it automatically plays its opening move again.
- **Configure Players** - updates Player 1 Name, Player 1 Symbol, and (in PvP only) Player 2 Name for the current session **before the first move**. After a move has been made it returns `GAME_ALREADY_STARTED`; click **Restart Game** first if you want to rename players mid-session.
- **Refresh State** - fetches the current server-side state for the active session (useful if the state or scoreboard looks out of date in live mode).
- **Create Game** - starts a brand-new session from the current **Game Setup** values whenever you want to switch mode, symbol, or players.

### 5. Live mode extras
- Reloading the page in live mode restores the last active session in that browser via `localStorage` + `GET /api/getState`.
- Sessions live in the backend's memory and expire after 60 minutes of inactivity (or when the backend restarts). If a restored session is no longer found, the UI shows `GAME_NOT_FOUND`, clears the saved session, and asks you to create a new game.
- If a request cannot reach the backend, the Message panel shows `NETWORK_ERROR`; if it takes longer than 10 seconds, it shows `TIMEOUT`.

### 6. Error messages
Errors appear in red in the **Message** panel as `Error [CODE]: message` (for example `INVALID_NAME`, `CELL_OCCUPIED`, `NOT_YOUR_TURN`, or `GAME_ALREADY_FINISHED`). Correct the input or use **Create Game** / **Restart Game** and try again. In mock mode, reloading the page resets the game to the sample game.

## Run Tests

**Windows (PowerShell):**
```powershell
.\scripts\test.ps1
```

**Linux / macOS (bash):**
```bash
./scripts/test.sh
```

**Manual commands:**
```powershell
# compile everything
New-Item -ItemType Directory -Force out | Out-Null
$sources = Get-ChildItem -Recurse src -Filter *.java | ForEach-Object FullName
javac -d out @sources

# run all Java test suites (Day2, Day3, Day7, AI, GameService, JsonUtil, HTTP API)
java -cp out tictactoe.test.AllTests

# run frontend mock API tests (Node built-in test runner)
node --test frontend/tests/mock-api.test.js
```

GitHub Actions runs the same backend and frontend checks on every push to `main` and every pull request (`.github/workflows/ci.yml`).

## Troubleshooting

- **PowerShell blocks `run-backend.ps1` / `test.ps1`:** run `powershell -ExecutionPolicy Bypass -File .\scripts\run-backend.ps1` (or `test.ps1`).
- **Port 8080 is already in use:** start the backend on another port, e.g. `.\scripts\run-backend.ps1 -Port 9090` (Linux/macOS: `./scripts/run-backend.sh 9090`), set `API_BASE_URL` in `frontend/api.js` to `http://localhost:9090`, then open `http://localhost:8765/?live=1`.
- **Live mode shows `NETWORK_ERROR` or `TIMEOUT`:** make sure the backend terminal is still running and `http://localhost:8080/health` responds; check that the page URL includes `?live=1`.
- **`GAME_NOT_FOUND` after a reload or restart:** the backend was restarted or the session expired after 60 minutes of inactivity - click **Create Game**.
- **`INVALID_NAME`:** use 1-20 letters, digits, spaces, hyphens, or underscores, and make both names different.
- **`GAME_ALREADY_STARTED` from Configure Players:** moves were already played in this session - click **Restart Game** first, then **Configure Players**.

## Repository Structure
- `src/tictactoe/` - Java backend (`api/`, `engine/`, `ai/`, `store/`, `model/`, `error/`, `test/`)
- `frontend/` - Vanilla HTML/CSS/JS client (`index.html`, `style.css`, `app.js`, `api.js`, `mock-data.js`, `README.md`) and `tests/`
- `docs/` - Architecture, API contract, testing notes, and Day 1-7 development logs (`API.md`, `BACKEND.md`, `TESTING.md`, `DAY-1.md`-`DAY-7.md`)
- `scripts/` - Cross-platform helpers (`run-backend.ps1`, `run-backend.sh`, `test.ps1`, `test.sh`, `serve-frontend.js`)
- `.github/workflows/ci.yml` - Continuous integration (Java backend + Node frontend tests)
- `Deliverable 1.pdf` - `Deliverable 6.pdf` - Official course deliverables
- `PROJECT_EXECUTION_PLAN.md` - 7-day Sprint 4 execution and integration plan

## Documentation
- [API Contract](docs/API.md)
- [Backend Architecture](docs/BACKEND.md)
- [Testing & Verification](docs/TESTING.md)
- [Day-wise Logs (Days 1-7)](docs/README.md)
- [Frontend Notes](frontend/README.md)
