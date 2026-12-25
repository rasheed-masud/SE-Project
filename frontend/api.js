var API_BASE_URL = "http://localhost:8080";
var USE_MOCK_DATA = window.location.search.indexOf("live=1") === -1;
var mockGameState = null;
var mockSessionCounter = 1;

function setUseMockData(value) {
  USE_MOCK_DATA = value;
}

function setApiBaseUrl(url) {
  API_BASE_URL = url;
}

function sendApiRequest(path, body) {
  if (USE_MOCK_DATA) {
    return getMockResponse(path, body);
  }

  return fetch(API_BASE_URL + path, {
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
  }).catch(function () {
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

var INVALID_NAME_MSG =
  "Player names must be 1-20 characters (letters, digits, spaces, hyphens, underscores) and different from each other.";

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function findMockWinningLine(board, symbol) {
  var lines = [
    [[0, 0], [0, 1], [0, 2]],
    [[1, 0], [1, 1], [1, 2]],
    [[2, 0], [2, 1], [2, 2]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 1], [1, 1], [2, 1]],
    [[0, 2], [1, 2], [2, 2]],
    [[0, 0], [1, 1], [2, 2]],
    [[0, 2], [1, 1], [2, 0]]
  ];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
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

function isValidMockName(name) {
  if (!name || name.length < 1 || name.length > 20) return false;
  return /^[A-Za-z0-9 _-]+$/.test(name);
}

function buildMockPlayers(mode, player1Name, player1Symbol, player2Name) {
  var p1Name = (player1Name || "").trim() || "Player 1";
  var p1Symbol = player1Symbol === "O" ? "O" : "X";
  var p2IsComputer = mode === "PVAI";
  var p2Name = p2IsComputer ? "Computer" : ((player2Name || "").trim() || "Player 2");

  if (!isValidMockName(p1Name) || !isValidMockName(p2Name)) {
    return null;
  }
  if (p1Name.toLowerCase() === p2Name.toLowerCase()) {
    return null;
  }

  if (p1Symbol === "X") {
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
  err.error.code = code;
  err.error.status = status;
  err.error.message = message;
  return err;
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
    state.winningLine = [];
    state.currentTurn = symbol;
    state.scoreboard.finishedGames += 1;
    state.scoreboard.draws += 1;
  } else {
    state.status = "IN_PROGRESS";
    state.winner = null;
    state.winningLine = [];
    state.currentTurn = symbol === "X" ? "O" : "X";
  }
}

function chooseMockAiMove(board, aiSymbol) {
  var empties = [];
  for (var r = 0; r < 3; r++) {
    for (var c = 0; c < 3; c++) {
      if (!board[r][c]) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return null;

  var opponent = aiSymbol === "X" ? "O" : "X";
  for (var i = 0; i < empties.length; i++) {
    var winTest = clone(board);
    winTest[empties[i][0]][empties[i][1]] = aiSymbol;
    if (findMockWinningLine(winTest, aiSymbol)) return empties[i];
  }
  for (var j = 0; j < empties.length; j++) {
    var blockTest = clone(board);
    blockTest[empties[j][0]][empties[j][1]] = opponent;
    if (findMockWinningLine(blockTest, opponent)) return empties[j];
  }
  if (!board[1][1]) return [1, 1];
  return empties[0];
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

function getMockResponse(path, body) {
  var response = null;

  if (path === "/api/createGame") {
    var mode = body.mode || "PVP";
    var players = buildMockPlayers(mode, body.player1Name, body.player1Symbol, body.player2Name);
    if (!players) {
      return Promise.resolve(buildMockError("INVALID_NAME", 400, INVALID_NAME_MSG));
    }
    response = clone(MOCK_DATA.createGameResponse);
    response.sessionId = "mock-session-" + (++mockSessionCounter);
    response.mode = mode;
    response.players = players;
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else if (path === "/api/submitMove") {
    if (!mockGameState) {
      mockGameState = clone(MOCK_DATA.createGameResponse);
    }
    var row = Number(body.row);
    var col = Number(body.col);
    if (
      mockGameState.status !== "IN_PROGRESS" ||
      row < 0 || row > 2 || col < 0 || col > 2 ||
      mockGameState.board[row][col]
    ) {
      return Promise.resolve(buildMockError("INVALID_MOVE", 400, "That move is not valid."));
    }

    response = clone(MOCK_DATA.submitMoveResponse);
    response.board = clone(mockGameState.board);
    response.mode = mockGameState.mode;
    response.players = clone(mockGameState.players);
    response.scoreboard = clone(mockGameState.scoreboard);
    response.sessionId = body.sessionId || mockGameState.sessionId;

    applyMockMove(response, body.symbol, row, col);
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else if (path === "/api/getState") {
    response = clone(mockGameState || MOCK_DATA.createGameResponse);
    response.sessionId = body.sessionId || response.sessionId;
  } else if (path === "/api/restartGame") {
    var previous = mockGameState || MOCK_DATA.createGameResponse;
    response = clone(MOCK_DATA.createGameResponse);
    response.sessionId = body.sessionId || previous.sessionId;
    response.mode = previous.mode;
    response.players = clone(previous.players);
    response.scoreboard = clone(previous.scoreboard);
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else if (path === "/api/configurePlayers") {
    if (!mockGameState) {
      return Promise.resolve(buildMockError("GAME_NOT_FOUND", 404, "Game session not found."));
    }
    if (hasMockAnyMove(mockGameState.board)) {
      return Promise.resolve(buildMockError("GAME_ALREADY_STARTED", 409, "Cannot configure players after moves have been made."));
    }
    var updatedPlayers = buildMockPlayers(
      mockGameState.mode,
      body.player1Name,
      body.player1Symbol,
      body.player2Name
    );
    if (!updatedPlayers) {
      return Promise.resolve(buildMockError("INVALID_NAME", 400, INVALID_NAME_MSG));
    }
    response = clone(MOCK_DATA.createGameResponse);
    response.sessionId = body.sessionId || mockGameState.sessionId;
    response.mode = mockGameState.mode;
    response.players = updatedPlayers;
    response.scoreboard = clone(mockGameState.scoreboard);
    applyMockAiMoveIfNeeded(response);
    mockGameState = response;
  } else {
    response = buildMockError("UNSUPPORTED_OPERATION", 404, "The requested operation is not supported.");
  }

  return Promise.resolve(response);
}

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
