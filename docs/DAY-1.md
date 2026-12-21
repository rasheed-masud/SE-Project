# Day 1 Documentation — Foundation, Domain Model and API Contract

| Field | Value |
| --- | --- |
| Day | Day 1 of the Sprint 4 execution plan (D5 Day 1: `I1`, `O1`; milestone `M1`) |
| Date | 19–20 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51), Backend & Architecture Lead per D1 |
| Contribution area | Backend architecture, domain model, rules/store/AI/service foundations; API contract; frontend setup and mock client |
| Repository | `rasheed-masud/SE-Project`, branch `main` |
| Commits | `e6760ad`, `df47c81`, `30075b5`, `5b15346`, `8efcf61`, `85e075f`; merged via PR #1 (`63e923e`) |

## 1. Objective

Establish the project skeleton and freeze the frontend/backend interface so both sides could be
developed in parallel. On the backend this meant the package structure, domain objects, error types
and the first implementation of the game engine components; on the frontend it meant a runnable
HTML/CSS/JS shell with a mock API client whose responses match the backend JSON shape. This is D5
task `I1` (internal API contract, milestone `M1`) plus the Day 1 items of `PROJECT_EXECUTION_PLAN.md`.

## 2. Requirements covered (D2 → D3 traceability)

| D2 user requirement | D3 system requirement | Day 1 treatment |
| --- | --- | --- |
| `REQ-GAME-1` Select mode | `REQ-GAME-1.1` | `GameMode` with `PVP`/`PVAI` and string parsing |
| `REQ-GAME-2` Names/symbols | `REQ-GAME-2.1`, `REQ-GAME-5.2` | `Player`, `Symbol`, `Scoreboard` fields prepared |
| `REQ-GAME-4` Reject invalid moves | `REQ-GAME-4.1` | Validation rules and error codes defined |
| `REQ-GAME-5` Win/draw detection | `REQ-GAME-5.1` | Eight winning lines and board evaluation |
| `REQ-GAME-6` AI opponent | `REQ-GAME-6.1` | `AIOpponent` module created (wired later) |
| `REQ-ADMIN-1` Server-side state | `REQ-ADMIN-1.1` | `GameSession` + `SessionStore` |
| `REQ-ADMIN-2` Descriptive errors | `REQ-ADMIN-2.1` | `ErrorCode`/`GameException` catalogue with HTTP status |

## 3. Work completed

### Backend foundation (D3 component map)

| D3 component | Repository files |
| --- | --- |
| Domain objects | `src/tictactoe/model/Board.java`, `Symbol.java`, `Move.java`, `Player.java`, `GameMode.java`, `GameStatus.java`, `Scoreboard.java`, `GameSession.java` |
| Error handler types | `src/tictactoe/error/ErrorCode.java`, `GameException.java` (12 codes matching D3 Table 1) |
| Game Rules Engine | `src/tictactoe/engine/GameRulesEngine.java` — `validateMove`, `evaluateBoard`, `validateBoardState`, `Evaluation` |
| Session Store / Session Manager | `src/tictactoe/store/SessionStore.java` — `ConcurrentHashMap`, 60-minute TTL, `save/load/delete/size` |
| AI Opponent Module | `src/tictactoe/ai/AIOpponent.java` — win, block, depth-scored minimax (`10 - depth`, `depth - 10`, `0` for draw) |
| Service/API layer | `src/tictactoe/api/GameService.java`, `JsonUtil.java` — create/configure/submit/get/restart logic and dependency-free JSON |

### Frontend setup (`frontend/**`, owned by the frontend lead per D1)

* `index.html`, `style.css` — static page and styling.
* `mock-data.js` — mock game-state, move and error responses matching `JsonUtil.gameStateJson`.
* `api.js` — `API_BASE_URL = http://localhost:8080`, `USE_MOCK_DATA` flag and the five client
  functions `createGame`, `configurePlayers`, `submitMove`, `getGameState`, `restartGame`.
* `app.js`, `README.md` — initial app wiring and run notes.

### Shared guidance

* `PROJECT_EXECUTION_PLAN.md` — 7-day backend/frontend/documentation plan, integration order,
  branch/commit rules and repository hygiene rules.

## 4. API contract frozen on Day 1 (D5 `I1` / `M1`)

All operations use `POST` with JSON; every successful response reuses the same game-state shape.

| Operation | Path | Request fields | D3 requirement |
| --- | --- | --- | --- |
| CreateGame | `/api/createGame` | `mode`, `player1Name`, `player1Symbol`, `player2Name` | `REQ-GAME-1.1` |
| ConfigurePlayers | `/api/configurePlayers` | `sessionId`, `player1Name`, `player1Symbol`, `player2Name` | `REQ-GAME-2.1` |
| SubmitMove | `/api/submitMove` | `sessionId`, `symbol`, `row`, `col` | `REQ-GAME-3.1` |
| GetGameState | `/api/getState` | `sessionId` | `REQ-ADMIN-1.1` |
| RestartGame | `/api/restartGame` | `sessionId` | `REQ-GAME-7.1` |

```json
{
  "success": true,
  "sessionId": "mock-session-123",
  "mode": "PVP",
  "status": "IN_PROGRESS",
  "currentTurn": "X",
  "board": [["", "", ""], ["", "", ""], ["", "", ""]],
  "players": {
    "X": { "name": "Player 1", "symbol": "X", "isComputer": false },
    "O": { "name": "Player 2", "symbol": "O", "isComputer": false }
  },
  "winner": null,
  "winningLine": null,
  "scoreboard": { "xWins": 0, "oWins": 0, "draws": 0, "finishedGames": 0 }
}
```

```json
{ "success": false, "error": { "code": "CELL_OCCUPIED", "status": 409, "message": "That cell is already taken. Please choose an empty cell." } }
```

## 5. Key design decisions

* The frontend never computes rules (D5 `I1`); it renders backend state and displays backend errors.
* All authoritative session state lives on the server (`REQ-ADMIN-1.1`); the client only holds `sessionId`.
* Session IDs use 128 bits of `SecureRandom` noise, URL-safe Base64 without padding.
* Sessions expire after 60 minutes of inactivity; this is an implementation limit not specified in D3.
* Rules are validated centrally in `GameRulesEngine`, including illegal board states (wrong mark
  counts or two winners), so API callers cannot bypass them (`REQ-GAME-4.1`).
* JSON support is handwritten to avoid adding a build dependency or external library.

## 6. Deliverable and guidance compliance

* D1: this change stays in the owner's area (backend lead) and adds API/architecture documentation;
  it is reviewed through PR #1 before integration.
* D4: building the core engine before extra features and freezing the API as a contract mitigate
  the "late delivery" and "integration mismatch" risks.
* D5: `I1` reaches `M1` (contract approved end of Day 1); no frontend/backend code was guessed
  against an unfrozen field name.
* D6: module separation gives early evidence for Test `3.7` (`NFR-MAINT-1`); the seven formal NFR
  tests are scheduled for `I7`/`I8` and were not run on Day 1.

## 7. Verification

```bash
find src -name "*.java" > /tmp/sources.txt && javac -d out @/tmp/sources.txt
```

Result: all Day 1 Java sources compiled successfully.  
Mock UI: opening `frontend/index.html` loaded the page and mock data without a backend.

## 8. Outcome and handoff notes

* Complete: package skeleton, contract, engine foundations and runnable mock UI.
* Not yet available: an HTTP endpoint (added on Day 4) and automated tests (added on Day 2).
* `GameService` already contains create/configure/submit/get/restart logic, but the frontend
  was still using mock responses at the end of Day 1.
* D5 places AI implementation on Days 4–5 and `I5` on Days 4–5; the code was front-loaded here,
  with formal black-box verification still pending (see `DELIVERABLE-ALIGNMENT.md`).
