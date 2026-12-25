# Backend Architecture (`src/tictactoe/`)

## Package Map
- `tictactoe.api` — `GameService` (synchronized session/game orchestration), `JsonUtil` (dependency-free JSON serializer & parser), `GameHttpServer` (JDK `com.sun.net.httpserver.HttpServer` on port `8080` with CORS)
- `tictactoe.engine` — `GameRulesEngine` (pure move validation, board parity validation, win/draw evaluation; zero web or storage imports)
- `tictactoe.ai` — `AIOpponent` (minimax opponent using `GameRulesEngine` only)
- `tictactoe.store` — `SessionStore` (`ConcurrentHashMap` with 60-minute inactivity TTL)
- `tictactoe.model` — `Board`, `Symbol`, `Move`, `Player`, `Scoreboard`, `GameSession`, `GameMode`, `GameStatus`
- `tictactoe.error` — `ErrorCode`, `GameException`
- `tictactoe.test` — `Day2Test`, `Day3Test`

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
find src -name "*.java" > /tmp/sources.txt
javac -d out @/tmp/sources.txt
java -cp out tictactoe.api.GameHttpServer 8080
```
