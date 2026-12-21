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

function buildMockPlayers(mode, player1Name, player1Symbol, player2Name) {
  var p1Name = (player1Name || "").trim() || "Player 1";
  var p1Symbol = player1Symbol === "O" ? "O" : "X";
  var p2IsComputer = mode === "PVAI";
  var p2Name = p2IsComputer ? "Computer" : ((player2Name || "").trim() || "Player 2");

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
  var err = JSON.parse(JSON.stringify(MOCK_DATA.errorResponse));
  err.error.code = code;
  err.error.status = status;
  err.error.message = message;
  return err;
}

function getMockResponse(path, body) {
  var response = null;

  if (path === "/api/createGame") {
    var mode = body.mode || "PVP";
    var players = buildMockPlayers(mode, body.player1Name, body.player1Symbol, body.player2Name);
    if (!players) {
      return Promise.resolve(buildMockError("INVALID_NAME", 400, "Player names must be different."));
    }
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = "mock-session-" + (++mockSessionCounter);
    response.mode = mode;
    response.players = players;
    mockGameState = response;
  } else if (path === "/api/submitMove") {
    if (!mockGameState) {
      mockGameState = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    }
    var row = Number(body.row);
    var col = Number(body.col);
    if (
      mockGameState.status !== "IN_PROGRESS" ||
      row < 0 || row > 2 || col < 0 || col > 2 ||
      mockGameState.board[row][col]
    ) {
      response = JSON.parse(JSON.stringify(MOCK_DATA.errorResponse));
      response.error.code = "INVALID_MOVE";
      response.error.status = 400;
      response.error.message = "That move is not valid.";
      return Promise.resolve(response);
    }

    response = JSON.parse(JSON.stringify(MOCK_DATA.submitMoveResponse));
    response.board = JSON.parse(JSON.stringify(mockGameState.board));
    response.board[row][col] = body.symbol;
    response.mode = mockGameState.mode;
    response.players = JSON.parse(JSON.stringify(mockGameState.players));
    response.scoreboard = JSON.parse(JSON.stringify(mockGameState.scoreboard));
    response.sessionId = body.sessionId || mockGameState.sessionId;

    var winningLine = findMockWinningLine(response.board, body.symbol);
    if (winningLine) {
      response.status = body.symbol === "X" ? "X_WON" : "O_WON";
      response.winner = body.symbol;
      response.winningLine = winningLine;
      response.currentTurn = body.symbol;
      response.scoreboard.finishedGames += 1;
      if (body.symbol === "X") {
        response.scoreboard.xWins += 1;
      } else {
        response.scoreboard.oWins += 1;
      }
    } else if (isMockBoardFull(response.board)) {
      response.status = "DRAW";
      response.winner = null;
      response.winningLine = [];
      response.currentTurn = body.symbol;
      response.scoreboard.finishedGames += 1;
      response.scoreboard.draws += 1;
    } else {
      response.status = "IN_PROGRESS";
      response.winner = null;
      response.winningLine = [];
      response.currentTurn = body.symbol === "X" ? "O" : "X";
    }
    mockGameState = response;
  } else if (path === "/api/getState") {
    response = mockGameState
      ? JSON.parse(JSON.stringify(mockGameState))
      : JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = body.sessionId || response.sessionId;
  } else if (path === "/api/restartGame") {
    var previous = mockGameState || MOCK_DATA.createGameResponse;
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = body.sessionId || previous.sessionId;
    response.mode = previous.mode;
    response.players = JSON.parse(JSON.stringify(previous.players));
    response.scoreboard = JSON.parse(JSON.stringify(previous.scoreboard));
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
      return Promise.resolve(buildMockError("INVALID_NAME", 400, "Player names must be different."));
    }
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = body.sessionId || mockGameState.sessionId;
    response.mode = mockGameState.mode;
    response.players = updatedPlayers;
    response.scoreboard = JSON.parse(JSON.stringify(mockGameState.scoreboard));
    mockGameState = response;
  } else {
    response = JSON.parse(JSON.stringify(MOCK_DATA.errorResponse));
    response.error.code = "UNSUPPORTED_OPERATION";
    response.error.status = 404;
    response.error.message = "The requested operation is not supported.";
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
