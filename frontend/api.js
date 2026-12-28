var API_BASE_URL = (typeof window.TTT_API_BASE_URL === "string" && window.TTT_API_BASE_URL) || "http://localhost:8080";
var USE_MOCK_DATA = window.location.search.indexOf("live=1") === -1;
var REQUEST_TIMEOUT_MS = 10000;

// Optional deploy override: ?live=1&api=https://your-backend.example.com
(function () {
  var match = /[?&]api=([^&#]+)/.exec(window.location.search || "");
  if (match) {
    try {
      API_BASE_URL = decodeURIComponent(match[1]);
    } catch (e) {
      // Keep the default API base URL if the parameter is malformed.
    }
  }
})();

var MOCK_WIN_LINES = [
  [[0, 0], [0, 1], [0, 2]],
  [[1, 0], [1, 1], [1, 2]],
  [[2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 1], [1, 1], [2, 1]],
  [[0, 2], [1, 2], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[0, 2], [1, 1], [2, 0]]
];

var INVALID_NAME_MSG =
  "Player names must be 1-20 characters (letters, digits, spaces, hyphens, underscores) and different from each other.";

var MOCK_ERRORS = {
  MALFORMED_REQUEST: [400, "The request could not be understood. Please check the request format."],
  INVALID_MODE: [400, "Unsupported game mode. Allowed values: PvP, PvAI."],
  INVALID_SYMBOL: [400, "Players must use different symbols (X and O)."],
  INVALID_NAME: [400, INVALID_NAME_MSG],
  CELL_OUT_OF_RANGE: [400, "Row and column must be whole numbers from 0 to 2."],
  GAME_NOT_FOUND: [404, "Game session not found. Please start a new game."],
  UNSUPPORTED_OPERATION: [404, "The requested operation is not supported."],
  NOT_YOUR_TURN: [409, "It is not your turn."],
  CELL_OCCUPIED: [409, "That cell is already taken. Please choose an empty cell."],
  GAME_ALREADY_FINISHED: [409, "The game is already over. Restart the game to play again."],
  GAME_ALREADY_STARTED: [409, "Players cannot be changed once the game has started."]
};

var mockGameState = null;
var mockSessionCounter = 1;

function setUseMockData(value) {
  USE_MOCK_DATA = value;
}

function setApiBaseUrl(url) {
  API_BASE_URL = url;
}

function timedFetch(url, options) {
  if (typeof AbortController === "undefined") {
    return fetch(url, options);
  }
  var controller = new AbortController();
  var timer = setTimeout(function () {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  if (!options) {
    options = {};
  }
  options.signal = controller.signal;
  return fetch(url, options).then(function (response) {
    clearTimeout(timer);
    return response;
  }, function (error) {
    clearTimeout(timer);
    throw error;
  });
}

function sendApiRequest(path, body) {
  if (USE_MOCK_DATA) {
    return getMockResponse(path, body);
  }

  return timedFetch(API_BASE_URL.replace(/\/+$/, "") + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  }).then(function (response) {
    return response.text().then(function (text) {
      var data = null;

      try {
        data = JSON.parse(text);
      } catch (error) {
        return {
          success: false,
          error: {
            code: "BAD_RESPONSE",
            status: response.status,
            message: "Server returned invalid JSON."
          }
        };
      }

      return data;
    });
  }).catch(function (error) {
    if (error && error.name === "AbortError") {
      return {
        success: false,
        error: {
          code: "TIMEOUT",
          status: 0,
          message: "The request timed out. Please check that the server is running and try again."
        }
      };
    }
    return {
      success: false,
      error: {
        code: "NETWORK_ERROR",
        status: 0,
        message: "Could not connect to the server."
      }
    };
  });
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function isMockString(value) {
  return typeof value === "string";
}

function isMockStringOrNullOrUndefined(value) {
  return value === null || value === undefined || typeof value === "string";
}

function copyMockBoard(board) {
  return [board[0].slice(), board[1].slice(), board[2].slice()];
}

function findMockWinningLine(board, symbol) {
  for (var i = 0; i < MOCK_WIN_LINES.length; i++) {
    var line = MOCK_WIN_LINES[i];
    if (
      board[line[0][0]][line[0][1]] === symbol &&
      board[line[1][0]][line[1][1]] === symbol &&
      board[line[2][0]][line[2][1]] === symbol
    ) {
      return line;
    }
  }
  return null;
}

function isMockBoardFull(board) {
  for (var r = 0; r < 3; r++) {
    for (var c = 0; c < 3; c++) {
      if (!board[r][c]) return false;
    }
  }
  return true;
}

function mockBoardStatus(board) {
  if (findMockWinningLine(board, "X")) return "X_WON";
  if (findMockWinningLine(board, "O")) return "O_WON";
  if (isMockBoardFull(board)) return "DRAW";
  return "IN_PROGRESS";
}

function isValidMockName(name) {
  if (!name || name.length < 1 || name.length > 20) return false;
  return /^[\p{L}\p{N} _-]+$/u.test(name);
}

function normalizeMockMode(value) {
  if (!isMockString(value)) return null;
  var v = value.trim().toUpperCase();
  if (v === "PVP" || v === "PLAYER_VS_PLAYER") return "PVP";
  if (v === "PVAI" || v === "PLAYER_VS_AI") return "PVAI";
  return null;
}

function normalizeMockSymbol(value) {
  if (!isMockString(value)) return null;
  var v = value.trim().toUpperCase();
  if (v === "X" || v === "O") return v;
  return null;
}

function buildMockPlayers(mode, player1Name, player1Symbol, player2Name) {
  var p1Name = (player1Name || "").trim() || "Player 1";
  var p2IsComputer = mode === "PVAI";
  // In PVAI the opponent is always "Computer"; ignore any Player 2 name.
  var p2Name = p2IsComputer ? "Computer" : ((player2Name || "").trim() || "Player 2");

  if (!isValidMockName(p1Name) || !isValidMockName(p2Name)) {
    return null;
  }
  if (p1Name.toLowerCase() === p2Name.toLowerCase()) {
    return null;
  }

  var rawSymbol = (player1Symbol || "").trim();
  var p1SymbolValue = rawSymbol === "" ? "X" : normalizeMockSymbol(rawSymbol);
  if (p1SymbolValue === null) {
    return null;
  }

  if (p1SymbolValue === "X") {
    return {
      X: { name: p1Name, symbol: "X", isComputer: false },
      O: { name: p2Name, symbol: "O", isComputer: p2IsComputer }
    };
  }
  return {
    X: { name: p2Name, symbol: "X", isComputer: p2IsComputer },
    O: { name: p1Name, symbol: "O", isComputer: false }
  };
}

function hasMockAnyMove(board) {
  for (var r = 0; r < 3; r++) {
    for (var c = 0; c < 3; c++) {
      if (board[r][c]) return true;
    }
  }
  return false;
}

function buildMockError(code, status, message) {
  var err = clone(MOCK_DATA.errorResponse);
  var known = MOCK_ERRORS[code];
  err.error.code = code;
  err.error.status = status !== undefined ? status : (known ? known[0] : 400);
  err.error.message = message !== undefined ? message : (known ? known[1] : "Something went wrong.");
  return err;
}

function mockError(code) {
  return buildMockError(code);
}

function applyMockMove(state, symbol, row, col) {
  state.board[row][col] = symbol;
  var winningLine = findMockWinningLine(state.board, symbol);
  if (winningLine) {
    state.status = symbol === "X" ? "X_WON" : "O_WON";
    state.winner = symbol;
    state.winningLine = winningLine;
    state.currentTurn = symbol;
    state.scoreboard.finishedGames += 1;
    if (symbol === "X") {
      state.scoreboard.xWins += 1;
    } else {
      state.scoreboard.oWins += 1;
    }
  } else if (isMockBoardFull(state.board)) {
    state.status = "DRAW";
    state.winner = null;
    state.winningLine = null;
    state.currentTurn = symbol;
    state.scoreboard.finishedGames += 1;
    state.scoreboard.draws += 1;
  } else {
    state.status = "IN_PROGRESS";
    state.winner = null;
    state.winningLine = null;
    state.currentTurn = symbol === "X" ? "O" : "X";
  }
}

function mockMinimax(board, maximizing, aiSymbol, opponent, depth, alpha, beta) {
  var status = mockBoardStatus(board);
  if (status === "DRAW") return 0;
  if (status === (aiSymbol === "X" ? "X_WON" : "O_WON")) return 10 - depth;
  if (status === (opponent === "X" ? "X_WON" : "O_WON")) return depth - 10;

  var best;
  var r;
  var c;
  var score;
  if (maximizing) {
    best = -Infinity;
    for (r = 0; r < 3; r++) {
      for (c = 0; c < 3; c++) {
        if (board[r][c]) continue;
        board[r][c] = aiSymbol;
        score = mockMinimax(board, false, aiSymbol, opponent, depth + 1, alpha, beta);
        board[r][c] = "";
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (alpha >= beta) return best;
      }
    }
    return best;
  }
  best = Infinity;
  for (r = 0; r < 3; r++) {
    for (c = 0; c < 3; c++) {
      if (board[r][c]) continue;
      board[r][c] = opponent;
      score = mockMinimax(board, true, aiSymbol, opponent, depth + 1, alpha, beta);
      board[r][c] = "";
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (alpha >= beta) return best;
    }
  }
  return best;
}

// Mirrors backend AIOpponent.chooseMove: immediate win, immediate block, then minimax.
function chooseMockAiMove(board, aiSymbol) {
  var empties = [];
  for (var r = 0; r < 3; r++) {
    for (var c = 0; c < 3; c++) {
      if (!board[r][c]) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return null;

  var opponent = aiSymbol === "X" ? "O" : "X";
  var i;
  for (i = 0; i < empties.length; i++) {
    var winTest = copyMockBoard(board);
    winTest[empties[i][0]][empties[i][1]] = aiSymbol;
    if (findMockWinningLine(winTest, aiSymbol)) return empties[i];
  }
  for (i = 0; i < empties.length; i++) {
    var blockTest = copyMockBoard(board);
    blockTest[empties[i][0]][empties[i][1]] = opponent;
    if (findMockWinningLine(blockTest, opponent)) return empties[i];
  }

  var bestScore = -Infinity;
  var bestMove = empties[0];
  var rootBoard = copyMockBoard(board);
  for (i = 0; i < empties.length; i++) {
    rootBoard[empties[i][0]][empties[i][1]] = aiSymbol;
    var score = mockMinimax(rootBoard, false, aiSymbol, opponent, 1, bestScore, Infinity);
    rootBoard[empties[i][0]][empties[i][1]] = "";
    if (score > bestScore) {
      bestScore = score;
      bestMove = empties[i];
    }
  }
  return bestMove;
}

function applyMockAiMoveIfNeeded(state) {
  if (state.mode !== "PVAI" || state.status !== "IN_PROGRESS") return;
  var current = state.players && state.players[state.currentTurn];
  if (!current || !current.isComputer) return;
  var aiMove = chooseMockAiMove(state.board, state.currentTurn);
  if (aiMove) {
    applyMockMove(state, state.currentTurn, aiMove[0], aiMove[1]);
  }
}

function getMockSessionError(body) {
  if (!mockGameState) {
    return mockError("GAME_NOT_FOUND");
  }
  if (!isMockString(body.sessionId) || body.sessionId.trim() !== mockGameState.sessionId) {
    return mockError("GAME_NOT_FOUND");
  }
  return null;
}

function parseMockInt(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    if (Number.isInteger(value) && value >= -2147483648 && value <= 2147483647) return value;
    throw new Error("malformed");
  }
  if (typeof value === "string") {
    var trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) throw new Error("malformed");
    var parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < -2147483648 || parsed > 2147483647) throw new Error("malformed");
    return parsed;
  }
  throw new Error("malformed");
}

function resolveMockPlayers(mode, body) {
  var names = [body.player1Name, body.player2Name];
  for (var i = 0; i < names.length; i++) {
    if (!isMockStringOrNullOrUndefined(names[i])) {
      return { error: mockError("MALFORMED_REQUEST") };
    }
  }
  if (!isMockStringOrNullOrUndefined(body.player1Symbol)) {
    return { error: mockError("MALFORMED_REQUEST") };
  }
  if (isMockString(body.player1Symbol) && body.player1Symbol.trim() !== "" &&
      normalizeMockSymbol(body.player1Symbol) === null) {
    return { error: mockError("INVALID_SYMBOL") };
  }
  var players = buildMockPlayers(mode, body.player1Name, body.player1Symbol, body.player2Name);
  if (!players) {
    return { error: mockError("INVALID_NAME") };
  }
  return { players: players };
}

function getMockResponse(path, body) {
  var response = null;
  body = body || {};

  if (path === "/api/createGame") {
    if (!isMockStringOrNullOrUndefined(body.mode)) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var mode = normalizeMockMode(body.mode);
    if (!mode) {
      return Promise.resolve(mockError("INVALID_MODE"));
    }
    var resolved = resolveMockPlayers(mode, body);
    if (resolved.error) {
      return Promise.resolve(resolved.error);
    }
    response = clone(MOCK_DATA.createGameResponse);
    response.sessionId = "mock-session-" + (++mockSessionCounter);
    response.mode = mode;
    response.players = resolved.players;
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else if (path === "/api/submitMove") {
    if (!isMockStringOrNullOrUndefined(body.sessionId) ||
        !isMockStringOrNullOrUndefined(body.symbol)) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var row;
    var col;
    try {
      row = parseMockInt(body.row);
      col = parseMockInt(body.col);
    } catch (e) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var sessionError = getMockSessionError(body);
    if (sessionError) {
      return Promise.resolve(sessionError);
    }
    if (body.symbol === null || body.symbol === undefined || row === null || col === null) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var symbol = normalizeMockSymbol(body.symbol);
    if (!symbol) {
      return Promise.resolve(mockError("INVALID_SYMBOL"));
    }
    if (mockGameState.status !== "IN_PROGRESS") {
      return Promise.resolve(mockError("GAME_ALREADY_FINISHED"));
    }
    if (symbol !== mockGameState.currentTurn) {
      return Promise.resolve(mockError("NOT_YOUR_TURN"));
    }
    if (row < 0 || row > 2 || col < 0 || col > 2) {
      return Promise.resolve(mockError("CELL_OUT_OF_RANGE"));
    }
    if (mockGameState.board[row][col]) {
      return Promise.resolve(mockError("CELL_OCCUPIED"));
    }

    response = clone(mockGameState);
    applyMockMove(response, symbol, row, col);
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else if (path === "/api/getState") {
    if (!isMockStringOrNullOrUndefined(body.sessionId)) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var stateError = getMockSessionError(body);
    if (stateError) {
      return Promise.resolve(stateError);
    }
    response = clone(mockGameState);
  } else if (path === "/api/restartGame") {
    if (!isMockStringOrNullOrUndefined(body.sessionId)) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var restartError = getMockSessionError(body);
    if (restartError) {
      return Promise.resolve(restartError);
    }
    var previous = mockGameState;
    response = clone(MOCK_DATA.createGameResponse);
    response.sessionId = previous.sessionId;
    response.mode = previous.mode;
    response.players = clone(previous.players);
    response.scoreboard = clone(previous.scoreboard);
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else if (path === "/api/configurePlayers") {
    if (!isMockStringOrNullOrUndefined(body.sessionId)) {
      return Promise.resolve(mockError("MALFORMED_REQUEST"));
    }
    var configError = getMockSessionError(body);
    if (configError) {
      return Promise.resolve(configError);
    }
    if (hasMockAnyMove(mockGameState.board)) {
      return Promise.resolve(mockError("GAME_ALREADY_STARTED"));
    }
    var updated = resolveMockPlayers(mockGameState.mode, body);
    if (updated.error) {
      return Promise.resolve(updated.error);
    }
    response = clone(MOCK_DATA.createGameResponse);
    response.sessionId = mockGameState.sessionId;
    response.mode = mockGameState.mode;
    response.players = updated.players;
    response.scoreboard = clone(mockGameState.scoreboard);
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else {
    response = mockError("UNSUPPORTED_OPERATION");
  }

  return Promise.resolve(response);
}

// The initial mock board shown in offline mode corresponds to this ready session.
mockGameState = clone(MOCK_DATA.createGameResponse);

function createGame(mode, player1Name, player1Symbol, player2Name) {
  var body = {
    mode: mode,
    player1Name: player1Name,
    player1Symbol: player1Symbol,
    player2Name: player2Name
  };
  return sendApiRequest("/api/createGame", body);
}

function configurePlayers(sessionId, player1Name, player1Symbol, player2Name) {
  var body = {
    sessionId: sessionId,
    player1Name: player1Name,
    player1Symbol: player1Symbol,
    player2Name: player2Name
  };
  return sendApiRequest("/api/configurePlayers", body);
}

function submitMove(sessionId, symbol, row, col) {
  var body = {
    sessionId: sessionId,
    symbol: symbol,
    row: row,
    col: col
  };
  return sendApiRequest("/api/submitMove", body);
}

function getGameState(sessionId) {
  var body = {
    sessionId: sessionId
  };
  return sendApiRequest("/api/getState", body);
}

function restartGame(sessionId) {
  var body = {
    sessionId: sessionId
  };
  return sendApiRequest("/api/restartGame", body);
}
