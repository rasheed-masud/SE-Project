var API_BASE_URL = "http://localhost:8080";
var USE_MOCK_DATA = true;
var mockGameState = null;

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

function getMockResponse(path, body) {
  var response = null;

  if (path === "/api/createGame") {
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    var mode = body.mode || "PVP";
    var p1Name = (body.player1Name || "").trim() || "Player 1";
    var p1Symbol = body.player1Symbol === "O" ? "O" : "X";
    var p2Name = mode === "PVAI" ? "Computer" : ((body.player2Name || "").trim() || "Player 2");
    var p2IsComputer = mode === "PVAI";

    response.mode = mode;

    if (p1Symbol === "X") {
      response.players.X = { name: p1Name, symbol: "X", isComputer: false };
      response.players.O = { name: p2Name, symbol: "O", isComputer: p2IsComputer };
    } else {
      response.players.X = { name: p2Name, symbol: "X", isComputer: p2IsComputer };
      response.players.O = { name: p1Name, symbol: "O", isComputer: false };
    }
    mockGameState = response;
  } else if (path === "/api/submitMove") {
    if (!mockGameState) {
      mockGameState = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    }
    response = JSON.parse(JSON.stringify(MOCK_DATA.submitMoveResponse));
    var row = Number(body.row);
    var col = Number(body.col);
    if (row >= 0 && row <= 2 && col >= 0 && col <= 2) {
      response.board = JSON.parse(JSON.stringify(mockGameState.board));
      response.board[row][col] = body.symbol;
      response.currentTurn = body.symbol === "X" ? "O" : "X";
      response.mode = mockGameState.mode;
      response.players = mockGameState.players;
      response.scoreboard = mockGameState.scoreboard;
      response.sessionId = body.sessionId || mockGameState.sessionId;
      mockGameState = response;
    }
  } else if (path === "/api/getState") {
    response = mockGameState
      ? JSON.parse(JSON.stringify(mockGameState))
      : JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = body.sessionId || response.sessionId;
  } else if (path === "/api/restartGame") {
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = body.sessionId || response.sessionId;
  } else if (path === "/api/configurePlayers") {
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
    response.sessionId = body.sessionId || response.sessionId;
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
