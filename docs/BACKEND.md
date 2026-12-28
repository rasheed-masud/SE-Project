# Backend Architecture (`src/tictactoe/`)

## Package Map
- `tictactoe.api` — `GameService` (synchronized session/game orchestration), `JsonUtil` (dependency-free JSON serializer & parser with 64-level nesting guard and trailing-data rejection), `GameHttpServer` (JDK `com.sun.net.httpserver.HttpServer` on port `8080` with CORS, `/health`, `/api/*` JSON fallback, 16 KB body cap, virtual-thread executor, and `INTERNAL_ERROR` fallback)
- `tictactoe.engine` — `GameRulesEngine` (pure move validation, board parity validation, win/draw evaluation; zero web or storage imports)
- `tictactoe.ai` — `AIOpponent` (minimax opponent using `GameRulesEngine` only)
- `tictactoe.store` — `SessionStore` (`ConcurrentHashMap` with 60-minute inactivity TTL)
- `tictactoe.model` — `Board`, `Symbol`, `Move`, `Player`, `Scoreboard`, `GameSession`, `GameMode`, `GameStatus`
- `tictactoe.error` — `ErrorCode`, `GameException`
- `tictactoe.test` — `Day2Test`, `Day3Test`, `Day7Test`, `AiOpponentTest`, `GameServiceTest`, `JsonUtilTest`, `HttpApiTest`, `AllTests`

## Key Flows

### Move Submission (`REQ-GAME-3.1`)
1. `GameService.submitMove` loads the `GameSession` from `SessionStore` (`GAME_NOT_FOUND` if missing).
2. `applyMove` validates the move via `GameRulesEngine.validateMove` (game not finished, valid turn, in-bounds `0..2`, empty cell).
3. Places the mark on `Board` and evaluates via `GameRulesEngine.evaluateBoard`.
4. If finished (`X_WON`, `O_WON`, `DRAW`), records the result once on `Scoreboard` (`recordResultOnce`); otherwise flips `currentTurn`.
5. In `PVAI` mode, if still `IN_PROGRESS` and the next player is `isComputer`, `playAiMove` computes and applies the AI reply in the same request.

### AI Opponent (`REQ-GAME-6.1`)
`AIOpponent.chooseMove(board, aiSymbol)`:
1. Checks for an immediate winning move via `rules.evaluateBoard`.
2. Checks for an immediate opponent-win block via `rules.hasWinningLine(copy, opponent)` (avoids `INVALID_BOARD_STATE` when AI is `X` and `xCount == oCount`).
3. Otherwise runs full `minimax` depth-scored search so the AI never loses.
4. `GameService.playAiMove` falls back to the first empty cell if an unexpected `GameException` occurs.

## Build & Run
```bash
mkdir -p out
find src -name "*.java" > out/sources.txt
javac -d out @out/sources.txt
java -cp out tictactoe.api.GameHttpServer 8080
```

Or on Windows PowerShell: `.\scripts\run-backend.ps1` (optionally `-Port 9090`).

Or on Linux / macOS: `./scripts/run-backend.sh` (optionally pass a port, e.g. `./scripts/run-backend.sh 9090`).

If no port argument is passed, `GameHttpServer` also reads the `PORT` environment variable (falling back to `8080`), which is how the included `Dockerfile` and `render.yaml` work on container hosts. `docker build -t se-tic-tac-toe-api .` and `docker run --rm -p 8080:8080 se-tic-tac-toe-api` start the API locally; see the root README "Deployment & Publishing" for hosted steps.

### Game Creation / Configuration
- Player names default to `Player 1` / `Player 2` (`Computer` in `PVAI`), must be 1–20 letters/digits/spaces/hyphens/underscores, and must differ (case-insensitive).
- Player 1 may choose `X` (default) or `O`; the other symbol goes to Player 2 / the computer.
- In `PVAI`, the opponent is always `Computer` and any supplied `player2Name` is ignored (on both `createGame` and `configurePlayers`).
- If the computer has `X`, its opening move is played automatically on creation, `configurePlayers`, and `restart`.
- The web UI no longer exposes a Configure Players button (it uses `createGame` from the setup screen and `restartGame` for new rounds), but the `configurePlayers` endpoint remains available and tested for API clients.

## HTTP Server Notes
- Each `/api/*` endpoint is a `POST` route; `OPTIONS` returns `204` with CORS headers; any other `/api/*` path falls back to a JSON `404 UNSUPPORTED_OPERATION` response with CORS headers.
- `GET /health` returns `{"success":true,"status":"ok"}` for readiness checks.
- Request bodies are capped at 16 KB and JSON nesting at 64 levels; violations return `400 MALFORMED_REQUEST` with a plain-English message.
- The server uses a virtual-thread-per-task executor (`Executors.newVirtualThreadPerTaskExecutor()`), while `GameService` methods remain `synchronized` for session consistency.
- Unexpected `RuntimeException`s are logged to `stderr` and returned as `500 INTERNAL_ERROR` without leaking details; `GameException`s are mapped to their documented status codes.
- A JVM shutdown hook stops the server cleanly.
