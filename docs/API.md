# API Contract

Base URL (local): `http://localhost:8080`  
Transport: `POST` with `Content-Type: application/json` (CORS enabled via `GameHttpServer`).

Request limits: bodies larger than **16 KB** are rejected with `400 MALFORMED_REQUEST`, JSON nesting deeper than **64** levels is rejected with `400 MALFORMED_REQUEST`, trailing data after the JSON object is rejected, and string fields must be JSON strings (numbers/booleans are rejected with `400 MALFORMED_REQUEST`).

## Shared Game-State Response (`200 OK`)

Every successful endpoint returns the full session state serialized by `JsonUtil.gameStateJson`:

```json
{
  "success": true,
  "sessionId": "bmTtcEKLLJiwKP7kwteW9g",
  "mode": "PVP",
  "status": "IN_PROGRESS",
  "currentTurn": "X",
  "board": [
    ["", "", ""],
    ["", "", ""],
    ["", "", ""]
  ],
  "players": {
    "X": { "name": "Alice", "symbol": "X", "isComputer": false },
    "O": { "name": "Bob", "symbol": "O", "isComputer": false }
  },
  "winner": null,
  "winningLine": null,
  "scoreboard": {
    "xWins": 0,
    "oWins": 0,
    "draws": 0,
    "finishedGames": 0
  }
}
```

- **`mode`**: `"PVP"` or `"PVAI"`
- **`status`**: `"IN_PROGRESS"`, `"X_WON"`, `"O_WON"`, or `"DRAW"`
- **`winner`**: `null`, `"X"`, or `"O"`
- **`winningLine`**: `null` or `[[r0,c0],[r1,c1],[r2,c2]]`

## Endpoints

### 1. `POST /api/createGame`
Creates a new session. In `PVAI` mode, `player2Name` is ignored (the opponent is always named `Computer`), and if `player1Symbol` is `"O"`, the AI (`X`) plays its opening move automatically before returning.
```json
{
  "mode": "PVP",
  "player1Name": "Alice",
  "player1Symbol": "X",
  "player2Name": "Bob"
}
```

### 2. `POST /api/configurePlayers`
Updates player names/symbols on an existing session before any move has been made (`GAME_ALREADY_STARTED` if a move already exists). In `PVAI` mode `player2Name` is ignored and the opponent stays `Computer` (with an AI opening move if it plays `X`). The web UI starts fresh games from the setup screen (`createGame`) and no longer shows a Configure Players button, but this endpoint remains available for API clients and tests.
```json
{
  "sessionId": "bmTtcEKLLJiwKP7kwteW9g",
  "player1Name": "Alice",
  "player1Symbol": "O",
  "player2Name": "Bob"
}
```

### 3. `POST /api/submitMove`
Validates and applies a move at `row` (`0–2`), `col` (`0–2`) for `symbol` (`"X"` or `"O"`). In `PVAI` mode, if the game remains `IN_PROGRESS`, the AI replies automatically in the same response.
```json
{
  "sessionId": "bmTtcEKLLJiwKP7kwteW9g",
  "symbol": "X",
  "row": 0,
  "col": 0
}
```

### 4. `POST /api/getState`
Returns the latest state for `sessionId` and refreshes session activity TTL.
```json
{
  "sessionId": "bmTtcEKLLJiwKP7kwteW9g"
}
```

### 5. `POST /api/restartGame`
Clears the board and resets status/turn (`X` starts) while preserving `mode`, `players`, `sessionId`, and `scoreboard`. In `PVAI` where AI is `X`, the AI plays its opening move automatically.
```json
{
  "sessionId": "bmTtcEKLLJiwKP7kwteW9g"
}
```

### 6. `GET /health`
Lightweight readiness check (CORS enabled). Returns `200 OK`:
```json
{
  "success": true,
  "status": "ok"
}
```

## Error Response Format

Serialized by `JsonUtil.errorJson` with the matching HTTP status code from `ErrorCode`:

```json
{
  "success": false,
  "error": {
    "code": "CELL_OCCUPIED",
    "status": 409,
    "message": "That cell is already taken. Please choose an empty cell."
  }
}
```

| Code | HTTP | Meaning |
| --- | --- | --- |
| `MALFORMED_REQUEST` | 400 | Missing/invalid JSON, required fields, non-string string fields, trailing data, body over 16 KB, or JSON nested deeper than 64 levels |
| `INVALID_MODE` | 400 | Mode is not `PVP` or `PVAI` |
| `INVALID_SYMBOL` | 400 | Symbol is not `X` or `O` |
| `INVALID_NAME` | 400 | Name invalid (`1–20` characters; letters, digits, spaces, `-`, `_`) or duplicate. Letters/digits are Unicode-aware (`Character.isLetterOrDigit`), so names such as `José`, `张伟`, or `Ahmed شريف` are accepted; combining marks, emoji, and punctuation are rejected |
| `CELL_OUT_OF_RANGE` | 400 | Row/col outside `0..2` |
| `GAME_NOT_FOUND` | 404 | Unknown or expired `sessionId` |
| `UNSUPPORTED_OPERATION` | 404 | Unknown `/api/*` endpoint (JSON + CORS fallback) or non-`POST` method |
| `NOT_YOUR_TURN` | 409 | Submitted symbol does not match `currentTurn` |
| `CELL_OCCUPIED` | 409 | Target cell already contains `X` or `O` |
| `GAME_ALREADY_FINISHED` | 409 | Move submitted after win or draw |
| `GAME_ALREADY_STARTED` | 409 | `configurePlayers` called after moves exist |
| `INVALID_BOARD_STATE` | 500 | Illegal board parity or dual-winner state |
| `INTERNAL_ERROR` | 500 | Unexpected server error (logged to stderr; details are not leaked to the client) |
