# Day 1 Documentation — Foundation, Domain Model and API Contract

| Field | Value |
| --- | --- |
| Day | Day 1 of the Sprint 4 execution plan |
| Date | 19–20 December 2026 |
| Author | Muhammad Ahmad Qaim (Roll No. 51), Backend & Architecture Lead |
| Contribution area | Backend architecture, domain model, rules/store/AI/service foundations; API contract; frontend setup and mock client |
| Repository | `rasheed-masud/SE-Project`, branch `main` |
| Commits | `e6760ad`, `df47c81`, `30075b5`, `5b15346`, `8efcf61`, `85e075f`; merged via PR #1 (`63e923e`) |

## 1. Objective

Establish the project skeleton and freeze the frontend/backend interface so that both sides could
be developed in parallel. On the backend this meant the package structure, domain objects, error
types and the first complete implementation of the game engine components; on the frontend it
meant a runnable HTML/CSS/JS shell with a mock API client and mock responses that match the
backend JSON shape (integration task `I1` in D5).

## 2. Requirements covered

* `REQ-GAME-1` — game mode selection (`PVP` / `PVAI`) represented by `GameMode`.
* `REQ-GAME-2` — player identity and symbol preference represented by `Player` and `Symbol`.
* `REQ-GAME-5` / `REQ-GAME-6` — win/draw evaluation hooks and the AI module prepared for later flows.
* `REQ-ADMIN-1` — game state kept in a server-side session store, independent of the UI.
* `REQ-ADMIN-2` — a common error code/exception model with HTTP status values.
* D3 architecture: layered packages `model/`, `error/`, `engine/`, `store/`, `ai/`, `api/`.

## 3. Work completed

### Backend foundation

* Core domain types: `Board`, `Symbol`, `Move`, `Player`, `GameMode`, `GameStatus`, `Scoreboard`, `GameSession`.
* Error model: `ErrorCode` (12 codes with HTTP status and plain-English message) and `GameException`.
* `GameRulesEngine`: eight winning lines, `validateMove`, `evaluateBoard`, `validateBoardState`,
  draw detection and an `Evaluation` result object.
* `SessionStore`: in-memory `ConcurrentHashMap` with 60-minute inactivity TTL and `save`, `load`,
  `delete`, `size`, `expireInactive`.
* `AIOpponent`: win-if-possible, block-opponent, then depth-scored minimax (`10 - depth`, `depth - 10`, `0` for draw).
* `GameService`: session creation, player configuration, move application, result recording,
  AI auto-reply hooks and 128-bit URL-safe session IDs from `SecureRandom`.
* `JsonUtil`: dependency-free JSON serialization of game state and errors plus a small JSON parser.
* `PROJECT_EXECUTION_PLAN.md`: 7-day backend/frontend/documentation plan, integration order,
  branching rules and repository hygiene rules.

### Frontend setup

* `frontend/index.html`, `frontend/style.css` — static page and styling.
* `frontend/mock-data.js` — mock game-state, move and error responses matching `JsonUtil.gameStateJson`.
* `frontend/api.js` — API base URL `http://localhost:8080`, `USE_MOCK_DATA` flag and client
  functions `createGame`, `configurePlayers`, `submitMove`, `getGameState`, `restartGame`.
* `frontend/app.js`, `frontend/README.md` — initial app wiring and run notes.

## 4. Files delivered

| File | Purpose |
| --- | --- |
| `src/tictactoe/model/*.java` | Domain state for sessions, boards, players, moves and scores |
| `src/tictactoe/error/ErrorCode.java`, `GameException.java` | Uniform validation/error reporting |
| `src/tictactoe/engine/GameRulesEngine.java` | Move validation, board legality, win/draw evaluation |
| `src/tictactoe/store/SessionStore.java` | Thread-safe session storage with TTL |
| `src/tictactoe/ai/AIOpponent.java` | Minimax opponent |
| `src/tictactoe/api/GameService.java`, `JsonUtil.java` | Service operations and JSON contract |
| `PROJECT_EXECUTION_PLAN.md` | Shared execution/integration/GitHub plan |
| `frontend/index.html`, `style.css`, `mock-data.js`, `api.js`, `app.js`, `README.md` | Mock-mode UI and API client |

## 5. API contract frozen on Day 1

All operations use `POST` with JSON; every successful response reuses the same game-state shape.

| Operation | Path | Request fields |
| --- | --- | --- |
| CreateGame | `/api/createGame` | `mode`, `player1Name`, `player1Symbol`, `player2Name` |
| ConfigurePlayers | `/api/configurePlayers` | `sessionId`, `player1Name`, `player1Symbol`, `player2Name` |
| SubmitMove | `/api/submitMove` | `sessionId`, `symbol`, `row`, `col` |
| GetGameState | `/api/getState` | `sessionId` |
| RestartGame | `/api/restartGame` | `sessionId` |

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

## 6. Key design decisions

* The frontend never computes rules; it only renders backend state and displays backend errors.
* All session state lives on the server; the client only holds `sessionId`.
* Session identifiers use 128 bits of `SecureRandom` noise, URL-safe Base64 without padding.
* Sessions expire after 60 minutes of inactivity to avoid unbounded memory growth.
* Rules are validated centrally in `GameRulesEngine`, including illegal board states
  (wrong mark counts or two winners), so API callers cannot bypass them.
* JSON support is handwritten to avoid adding a build dependency or external library.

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
