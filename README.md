# SE-Project - Tic-Tac-Toe (Group 10)

Full-stack **Tic-Tac-Toe** game engine and web frontend built for **Software Engineering (Fall 2026 - Group 10)** following Deliverables D1-D6.

## Play Online (No Setup Required)
Share this link with anyone on **mobile or desktop** to play instantly in the browser:
- **Live game:** https://rasheed-masud.github.io/SE-Project/

It runs the complete game (Player vs Player and unbeatable minimax AI, scoreboard, sound effects, haptics, and keyboard shortcuts) with zero installation or backend startup. To connect a deployed Java backend for server-side sessions, append `?live=1&api=https://<your-backend>`.

## Team & Roles

| Team Member | Roll No. | Primary Role |
| :--- | :--- | :--- |
| **Muhammad Rasheed Masud** | `BSDSF24A053` | Group Lead, Team Coordinator & Scrum Master |
| **Muhammad Ahmad Qaim** | `BSDSF24A051` | Backend & Testing |
| **Umer Zafar** | `BSDSF24A028` | Frontend Development |
| **Aqib Abbas** | `BSDSF24A035` | Documentation & Quality Assurance (QA) |

> **Note:** Team roles were fluid throughout the project. While each member focused on their primary area listed above, the team collaborated flexibly across development, testing, integration, and documentation as needed across sprints.

## Features
- **Real game UI:** setup screen, glass-style 3x3 board, active-turn player cards with live scoreboard, animated X/O marks, gold winning-line highlight, victory/draw modal, and toast notifications instead of raw status panels.
- **Mobile & desktop module (`frontend/device.js`):** responsive portrait/landscape layouts, `100dvh` / safe-area inset handling for notched phones, touch-friendly controls (`touch-action: manipulation`, no sticky hover states), optional haptic feedback on touch devices, installable PWA manifest (`frontend/manifest.json`), and desktop keyboard shortcuts (`1`–`9`, arrow keys, `R` restart, `N` new game, `M` mute).
- **Sound effects:** click, mark placement, AI move, game start, victory fanfare, draw, and error sounds synthesized with the Web Audio API (no audio files needed), with a persistent mute toggle.
- **Player vs Player (`PVP`)** and **Player vs AI (`PVAI`)** modes. The minimax AI never loses and automatically opens when it is assigned `X`; after every human move the AI replies automatically.
- **Scoreboard & state persistence:** tracks `X` wins, `O` wins, draws, and games played across rounds; reloading the page in live mode restores the active session via `localStorage` + `getState`.
- **Standalone mock mode & live mode:** open the frontend with no backend (offline mock mode using the same minimax AI and error codes) or connect it to the Java API with `?live=1`.
- **Hardened backend:** Java 21 HTTP server (`GameHttpServer`) with CORS, JSON `500 INTERNAL_ERROR` fallback, 16 KB request body cap, JSON nesting limit, and `GET /health` readiness check.
- **Deployment ready:** multi-stage `Dockerfile`, `render.yaml` blueprint, `netlify.toml`, `PORT` environment variable support, and a configurable frontend API URL (`?api=` or `window.TTT_API_BASE_URL`).

## Requirements
- **JDK 21 or newer** (`javac` and `java` on `PATH`; developed on JDK 27)
- **Node.js 18 or newer** for the frontend tests and local static server (optional for playing; any static file server works)
- **Docker** (optional, only for container builds/deployment)

## Quick Start

You can play in **live mode** (Java backend + web frontend) or **offline mock mode** (browser only, same UI).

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
- The frontend expects the API at `http://localhost:8080` by default (`API_BASE_URL` in `frontend/api.js`). To use another backend URL without editing code, add `?api=`: `http://localhost:8765/?live=1&api=http://localhost:9090`.

### Option B: Offline mock mode (no backend needed)

```powershell
node scripts\serve-frontend.js
```

Then open **http://localhost:8765/** (without `?live=1`). You can also just open `frontend/index.html` directly in a browser.

Mock mode runs entirely in the browser with the same rules, AI, sound effects, screens, and error messages as the live backend. It starts with the same setup screen; pick a mode and click **Start Game**.

## How to Play (after starting up)

Once the page is open at **http://localhost:8765/?live=1** (live) or **http://localhost:8765/** (mock), follow these steps.

### 1. Set up a game
On the **Ready for a match?** screen:
1. **Game Mode** - choose **Friends** (Player vs Player) or **vs Computer** (Player vs AI).
2. **Player 1 Name** (shown as **Your Name** vs Computer) - optional; defaults to `Player 1`. Names must be 1-20 characters using letters, digits, spaces, hyphens, or underscores, and the two players cannot have the same name.
3. **Mark** - choose **X** or **O**. **X always moves first.**
4. **Player 2 Name** (Friends mode only) - optional; defaults to `Player 2`. In **vs Computer** mode this field is hidden and the opponent is always **Computer (AI)**.
5. Click **Start Game**.

### 2. Play a round
- The board is centered between two player cards (**X** on the left, **O** on the right). The active player's card glows and shows a **TURN** badge, and the banner above the board says whose turn it is.
- Click any empty cell to place the current player's mark. In **Friends** mode, players alternate clicks (X, then O, and so on).
- In **vs Computer** mode:
  - If you picked **X**, you move first and the AI answers automatically after each of your moves.
  - If you picked **O**, the computer plays **X** first - its opening move appears on the board as soon as the game starts - and it replies automatically after every move you make.
  - While the AI request is in flight, cells are briefly disabled so a move cannot be sent twice.
- Occupied cells and cells that are not playable on the current turn are disabled.

### 3. Win, lose, or draw
- Complete a row, column, or diagonal to win. The three winning cells glow gold, the winner's card is highlighted, and a result window appears:
  - **You Win!** / **`<Name>` Wins!** with **Play Again** and **New Game** buttons.
  - **Computer Wins!** if the AI wins in **vs Computer** mode.
  - **It's a Draw!** if all nine cells are filled with no winner.
- The scoreboard stays visible in the middle card: **draws**, **Games: N**, and each player card's win count. It updates immediately and is kept across rounds of the same session.

### 4. Buttons & controls
- **Play Again** (result window) - clears the board and starts another round with the same mode, players, and scoreboard.
- **Restart Round** (below the board) - same as Play Again, available at any time during a round.
- **New Game** (top-right) or **New Game** in the result window - returns to the setup screen to change mode, names, or marks. The next **Start Game** creates a fresh game session.
- **Change Mode / Players** (below the board) - returns to the setup screen, pre-filled with the current players, so you can start a new game with different settings.
- **Sound button** (top-right speaker icon) - toggles sound effects on/off. The choice is saved in `localStorage` across visits. Click it once (or click anywhere on the page first) to enable browser audio.

> The old **Configure Players** and **Refresh State** buttons were removed from the UI to keep the game screen clean. Changing players/mode is now done from the setup screen before starting a new game. The backend `configurePlayers` endpoint still exists for API clients and is covered by tests.

### 5. Live mode extras
- Reloading the page in live mode restores the active game in that browser via `localStorage` + `POST /api/getState` and shows a "Welcome back" notice.
- Game sessions live in the backend's memory and expire after 60 minutes of inactivity (or when the backend restarts/rebuilds). If a saved session is gone, the page returns to the setup screen and shows a short notice.
- If a request cannot reach the backend, a red error toast appears with a readable message (`Could not connect to the server.`); requests time out after 10 seconds.

### 6. Error messages
Problems appear as a toast at the bottom of the screen (red for errors), for example duplicate/invalid names (`INVALID_NAME`) or a connection problem. Fix the input and try again. In mock mode, reloading the page returns to the setup screen.

## Deployment & Publishing

### Current status
The static game frontend is configured to auto-deploy to **GitHub Pages** via `.github/workflows/pages.yml` whenever `main` is updated:
- **Public URL:** https://rasheed-masud.github.io/SE-Project/

Anyone opening that link plays immediately on mobile or desktop with no setup (using the built-in browser engine with identical rules and minimax AI). The optional Java backend is **not deployed to a cloud host yet** — it runs locally at `http://localhost:8080` (from `scripts/run-backend.ps1` / `run-backend.sh`) and can be deployed to Render/Railway/Fly.io using the steps below if you want server-side sessions via `?live=1&api=<url>`.

### Publish the backend (Docker / Render / Railway / Fly.io)
The backend is a single JDK 21 HTTP server and reads the `PORT` environment variable when no port argument is given (defaults to `8080`), so it works on any container host.

**Local Docker test:**
```bash
docker build -t se-tic-tac-toe-api .
docker run --rm -p 8080:8080 se-tic-tac-toe-api
# health check: http://localhost:8080/health
```

**Render (quickest managed option):**
1. Push this repo to GitHub, then in Render choose **New > Blueprint** and select the repository. Render reads `render.yaml` (Docker runtime, `healthCheckPath: /health`, free plan).
2. Or create a **Web Service** manually: runtime **Docker**, Dockerfile path `./Dockerfile`, health check path `/health`.
3. After deploy, copy the public URL (for example `https://se-project-tic-tac-toe-api.onrender.com`) and verify `https://<your-backend>/health` returns `{"success":true,"status":"ok"}`.

**Railway / Fly.io:** create a new project from the repo; both detect the `Dockerfile`. Set/allow the platform's `PORT` variable; health check path is `/health`.

> Backend sessions are stored in memory, so a restart, redeploy, or free-tier spin-down clears active games (the UI handles this gracefully). That is fine for a course/demo deployment; for long-lived production use you would swap `SessionStore` for a persistent store.

### Publish the frontend (Netlify / Vercel / GitHub Pages / any static host)
The frontend needs no build step - publish the `frontend/` directory.

- **Netlify:** import the repo; `netlify.toml` already sets `publish = "frontend"`. No build command is needed.
- **Vercel / Render Static Site / Cloudflare Pages:** set the output/publish directory to `frontend`, no build command.
- **GitHub Pages** or any static server: serve the contents of `frontend/`.

Then point the deployed frontend at your deployed backend using either method:
1. Query string: `https://<your-frontend>/?live=1&api=https://<your-backend>` (URL-encode the API URL if it contains special characters).
2. Or set a global before loading `frontend/api.js` (for example in `frontend/index.html`): `<script>window.TTT_API_BASE_URL = "https://<your-backend>";</script>`.

Without `?live=1` the deployed frontend runs in offline mock mode, so the page still works even if you only publish the static frontend. CORS is already enabled on all `/api/*` routes and `/health`.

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
javac -Xlint:all -d out @sources

# run all Java test suites (Day2, Day3, Day7, AI, GameService, JsonUtil, HTTP API)
java -cp out tictactoe.test.AllTests

# run frontend tests (mock API + sound effects + mobile/desktop device module, Node built-in test runner)
node --test frontend/tests/mock-api.test.js frontend/tests/sounds.test.js frontend/tests/device.test.js
```

GitHub Actions runs the same backend and frontend checks on every push to `main` and every pull request (`.github/workflows/ci.yml`).

## Troubleshooting

- **PowerShell blocks `run-backend.ps1` / `test.ps1`:** run `powershell -ExecutionPolicy Bypass -File .\scripts\run-backend.ps1` (or `test.ps1`).
- **Port 8080 is already in use:** start the backend on another port, e.g. `.\scripts\run-backend.ps1 -Port 9090` (Linux/macOS: `./scripts/run-backend.sh 9090`), then open `http://localhost:8765/?live=1&api=http://localhost:9090` (or change `API_BASE_URL` in `frontend/api.js`).
- **Live mode shows a connection error toast:** make sure the backend terminal is still running and `http://localhost:8080/health` responds; check that the page URL includes `?live=1` and, if using a custom backend, `&api=...`.
- **"Your previous game expired" after a reload:** the backend restarted or the session was idle for 60 minutes - click **Start Game** to begin a new game.
- **Invalid name error:** use 1-20 letters, digits, spaces, hyphens, or underscores; leave the fields blank to use defaults (`Player 1` / `Player 2`), and make both names different.
- **No sound:** browsers only allow audio after a user gesture - click the page or the speaker button; also check the speaker icon is not muted (muted icon 🔇).
- **AI takes a moment:** the first minimax move runs on the backend/mock engine; cells stay disabled until the reply returns.

## Repository Structure
- `src/tictactoe/` - Java backend (`api/`, `engine/`, `ai/`, `store/`, `model/`, `error/`, `test/`)
- `frontend/` - Static game client (`index.html`, `style.css`, `app.js`, `api.js`, `sounds.js`, `device.js`, `manifest.json`, `mock-data.js`, `favicon.svg`, `README.md`) and `tests/`
- `docs/` - Architecture, API contract, testing notes, and Day 1-7 development logs (`API.md`, `BACKEND.md`, `TESTING.md`, `DAY-1.md`-`DAY-7.md`)
- `scripts/` - Cross-platform helpers (`run-backend.ps1`, `run-backend.sh`, `test.ps1`, `test.sh`, `serve-frontend.js`)
- `Dockerfile`, `.dockerignore`, `render.yaml` - Backend container build and Render blueprint
- `netlify.toml` - Static frontend publish config (`frontend/`)
- `.github/workflows/ci.yml` - Continuous integration (Java backend + Node frontend tests)
- `.github/workflows/pages.yml` - Automatic GitHub Pages deployment for `frontend/`
- `Deliverable 1.pdf` - `Deliverable 6.pdf` - Official course deliverables
- `PROJECT_EXECUTION_PLAN.md` - 7-day Sprint 4 execution and integration plan

## Documentation
- [API Contract](docs/API.md)
- [Backend Architecture](docs/BACKEND.md)
- [Testing & Verification](docs/TESTING.md)
- [Day-wise Logs (Days 1-7)](docs/README.md)
- [Frontend Notes](frontend/README.md)
