var API_BASE_URL = "http://localhost:8080";
var USE_MOCK_DATA = true;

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
    response.mode = body.mode || "PVP";
    response.players.X.name = body.player1Name || "Player 1";
    response.players.X.symbol = body.player1Symbol || "X";

    if (response.mode === "PVAI") {
      response.players.O.name = "Computer";
      response.players.O.isComputer = true;
      response.players.X.isComputer = false;
      if (response.players.X.symbol === "O") {
        response.players.X.name = body.player1Name || "Player 1";
        response.players.O.name = "Computer";
        response.players.O.symbol = "X";
        response.players.X.symbol = "O";
        response.currentTurn = "X";
      }
    } else {
      response.players.O.name = body.player2Name || "Player 2";
      response.players.O.isComputer = false;
      if (body.player1Symbol === "O") {
        response.players.X.symbol = "O";
        response.players.O.symbol = "X";
        response.players.X.name = body.player2Name || "Player 2";
        response.players.O.name = body.player1Name || "Player 1";
      }
    }
  } else if (path === "/api/submitMove") {
    response = JSON.parse(JSON.stringify(MOCK_DATA.submitMoveResponse));
    response.sessionId = body.sessionId || response.sessionId;
  } else if (path === "/api/getState") {
    response = JSON.parse(JSON.stringify(MOCK_DATA.createGameResponse));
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
