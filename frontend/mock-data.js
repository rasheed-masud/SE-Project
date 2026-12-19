// Mock responses that match the backend JSON shape (JsonUtil.gameStateJson)

var MOCK_DATA = {
  createGameResponse: {
    success: true,
    sessionId: "mock-session-123",
    mode: "PVP",
    status: "IN_PROGRESS",
    currentTurn: "X",
    board: [
      ["", "", ""],
      ["", "", ""],
      ["", "", ""]
    ],
    players: {
      X: { name: "Player 1", symbol: "X", isComputer: false },
      O: { name: "Player 2", symbol: "O", isComputer: false }
    },
    winner: null,
    winningLine: null,
    scoreboard: {
      xWins: 0,
      oWins: 0,
      draws: 0,
      finishedGames: 0
    }
  },

  submitMoveResponse: {
    success: true,
    sessionId: "mock-session-123",
    mode: "PVP",
    status: "IN_PROGRESS",
    currentTurn: "O",
    board: [
      ["X", "", ""],
      ["", "", ""],
      ["", "", ""]
    ],
    players: {
      X: { name: "Player 1", symbol: "X", isComputer: false },
      O: { name: "Player 2", symbol: "O", isComputer: false }
    },
    winner: null,
    winningLine: null,
    scoreboard: {
      xWins: 0,
      oWins: 0,
      draws: 0,
      finishedGames: 0
    }
  },

  errorResponse: {
    success: false,
    error: {
      code: "CELL_OCCUPIED",
      status: 409,
      message: "That cell is already taken. Please choose an empty cell."
    }
  }
};
