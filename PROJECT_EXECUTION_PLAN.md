# SE-Project Execution Plan (Tic-Tac-Toe)

Repo: `rasheed-masud/SE-Project`  
Product: Full-stack Tic-Tac-Toe (PvP + PvAI) per D1-D6.

## 1) Backend Plan (Roll 51 - Muhammad Ahmad Qaim, backend only)

**Scope (my part):** backend architecture/components, game state/turn handling, move submission flow (REQ-GAME-3.1), AI opponent (REQ-GAME-6.1). No frontend.

**7-day plan**
- **Day 1:** Package/architecture skeleton + core models/errors (`Board`, `Symbol`, `Move`, `GameSession`, `GameStatus`, `ErrorCode`).
- **Day 2:** `SessionStore` + `GameRulesEngine` (validation, win/draw evaluation hooks).
- **Day 3:** `GameService.submitMove()` (REQ-GAME-3.1): load session, validate, place mark, evaluate, update turn/status.
- **Day 4:** Session/state handling (`create/configure/getState/restart`) + scoreboard/result recording.
- **Day 5:** `AIOpponent` minimax (win, block, best guaranteed move; never loses) (REQ-GAME-6.1).
- **Day 6:** Integrate AI auto-reply in PvAI flow (AI-first when AI is X) + safe fallback for invalid AI move.
- **Day 7:** Hardening (secure session IDs, input/error handling), compile/tests, commit/push.

**Backend package map (D3)**
- `api/` service + JSON handling
- `engine/` rules/validation/evaluation
- `ai/` minimax opponent
- `store/` session storage
- `model/` domain objects
- `error/` error codes/exceptions

## 2) Frontend Plan (teammate, no backend code changes)

**Scope:** web UI only; consumes backend API contract. No changes to `src/tictactoe/**` backend logic.

**7-day plan**
- **Day 1 (Setup/contract):** Create app (React+Vite or plain HTML/CSS/JS), set API base URL, add `api.js` client + mock responses. Confirm API contract.
- **Day 2 (UI shell):** Mode select (PvP/PvAI), player/symbol form, 3x3 board, turn/status, scoreboard, restart button (mock data).
- **Day 3 (State/render):** Render from game-state JSON (`board`, `currentTurn`, `status`, `winner`, `winningLine`); cell click -> move action; block invalid clicks in UI.
- **Day 4 (Game flow):** Hook Create/Configure/GetState; show session/player names/symbols/scoreboard.
- **Day 5 (Moves/restart):** Hook SubmitMove + Restart; re-render full response (includes AI auto-move); disable board during requests.
- **Day 6 (Errors/polish):** Show backend error messages (not-your-turn, occupied, game over, invalid input), handle network errors, responsive cleanup.
- **Day 7 (Integration/test):** E2E with real backend: PvP win/draw, PvAI (human X/O), restart keeps scoreboard, refresh via GetGameState; add frontend run notes.

## 3) Documentation Plan

Keep D1-D6 PDFs as official deliverables; do not rewrite them. Add lightweight docs:

- **`README.md`**: project summary, team/roles, D1-D6 links, build/run/demo steps.
- **`docs/API.md`** (contract, source of truth): operations + JSON request/response examples.
  - `CreateGame` (mode, player names/symbols)
  - `ConfigurePlayers` (sessionId, names/symbols)
  - `SubmitMove` (sessionId, symbol, row, col)
  - `GetGameState` (sessionId)
  - `RestartGame` (sessionId)
  - Error shape: `{ success:false, error:{ code, status, message } }`
- **`docs/BACKEND.md`** (Roll 51): architecture map, REQ-GAME-3.1 flow, REQ-GAME-6.1 AI flow, assumptions/limits.
- **`docs/TESTING.md`**: manual/automated test cases for D6 (valid/invalid moves, win/draw, AI, restart, duplicate requests).
- **`CHANGELOG.md`** (optional): sprint-wise notable changes.

## 4) Integration Plan (Backend + Frontend + Docs)

### Contract-first integration
1. Freeze `docs/API.md` first (field names, types, errors, status values).
2. Backend implements exactly that contract; frontend codes against same contract/mock.
3. Use one shared game-state shape in every response:
   - `sessionId, mode, status, currentTurn, board[3][3], players, winner, winningLine, scoreboard`
4. Frontend never computes rules; it renders backend state and shows backend errors.

### Integration order
1. **Day 1:** API contract agreed + mock JSON samples.
2. **Day 2-3:** Backend core + frontend UI on mock.
3. **Day 4:** Connect Create/GetState.
4. **Day 5:** Connect SubmitMove/Restart (includes PvAI auto-move response).
5. **Day 6:** Error handling + edge cases.
6. **Day 7:** E2E test, docs update, release/demo.

### Responsibility split (to avoid conflicts)
- Backend owner: `src/tictactoe/**`, `docs/BACKEND.md`, backend sections of `docs/API.md`.
- Frontend owner: `frontend/**` (or `ui/**`), frontend sections of README.
- Shared (only by agreement): `README.md`, `docs/API.md`, `docs/TESTING.md`.

## 5) GitHub Instructions (careful integration, no errors)

### One-time setup
```bash
git clone git@github.com:rasheed-masud/SE-Project.git
cd SE-Project
git config user.name "Your Name"
git config user.email "you@example.com"
```

### Branch rule (do not work directly on main)
```bash
git checkout main
git pull origin main
git checkout -b backend/<short-task>   # Ahmad
# or
git checkout -b frontend/<short-task>  # frontend teammate
```

### Before every coding session
```bash
git checkout main
git pull origin main
git checkout your-branch
git merge main   # bring latest main into your branch
```

### Safe commit routine
```bash
git status
# review changes carefully (only your files)
git add <specific-files>
git commit -m "feat(scope): short clear message"
git push -u origin your-branch
```

### Pull Request / merge rules
- Open PR to `main`; do not force-push to `main`.
- PR must include: what changed, how tested, API impact (if any).
- If `docs/API.md` changed, tag both backend + frontend owners for review.
- Merge only after compile/test passes.

### Avoid common errors
- **Do not commit build output:** keep `out/`, `*.class`, `node_modules/`, `dist/` in `.gitignore`.
- **No secrets:** never commit private keys, tokens, `.env` secrets (commit `.env.example` only).
- **No unrelated files:** do not `git add .`; add specific files.
- **Contract lock:** frontend/backend must not guess field names—use `docs/API.md`.
- **Small commits:** one logical change per commit; easy to revert.
- **Pull before push:** always `git pull origin main` / merge main before pushing PR.
- **Conflict handling:** if conflict happens, resolve locally, compile/test, then commit merge.
- **Protect main (recommended):** GitHub setting -> require PR before merge, block force push.

### Quick checks before push
```bash
# backend
find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt

# repo hygiene
git status
git log --oneline -5
```

### Suggested commit messages
- `docs: add project execution and integration plan`
- `feat(backend): implement submit move flow`
- `feat(frontend): connect submit move API`
- `fix(api): align error response with contract`
