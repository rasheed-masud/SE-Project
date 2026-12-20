var currentSessionId = null;
var currentGameState = null;
var isRequestPending = false;

var modeSelect = document.getElementById("mode");
var player1NameInput = document.getElementById("player1Name");
var player1SymbolSelect = document.getElementById("player1Symbol");
var player2Group = document.getElementById("player2Group");
var player2NameInput = document.getElementById("player2Name");
var createGameBtn = document.getElementById("createGameBtn");
var restartBtn = document.getElementById("restartBtn");

var modeText = document.getElementById("modeText");
var playersText = document.getElementById("playersText");
var statusText = document.getElementById("statusText");
var turnText = document.getElementById("turnText");
var sessionText = document.getElementById("sessionText");
var messageText = document.getElementById("messageText");

var scoreXText = document.getElementById("scoreX");
var scoreOText = document.getElementById("scoreO");
var scoreDrawsText = document.getElementById("scoreDraws");
var scoreTotalText = document.getElementById("scoreTotal");

var cells = document.querySelectorAll(".cell");

function showMessage(text) {
  messageText.textContent = text;
}

function showError(errorObject) {
  if (errorObject && errorObject.message) {
    showMessage("Error: " + errorObject.message);
  } else {
    showMessage("Error: Something went wrong.");
  }
}

function formatStatus(status) {
  if (status === "IN_PROGRESS") return "In Progress";
  if (status === "X_WON") return "X Won!";
  if (status === "O_WON") return "O Won!";
  if (status === "DRAW") return "Draw!";
  return status || "-";
}

function isCellDisabled(row, col) {
  if (!currentGameState || currentGameState.status !== "IN_PROGRESS") return true;
  if (currentGameState.board[row][col]) return true;
  var currentPlayer = currentGameState.players && currentGameState.players[currentGameState.currentTurn];
  return !!(currentPlayer && currentPlayer.isComputer);
}

function togglePlayer2Input() {
  if (modeSelect.value === "PVAI") {
    player2Group.classList.add("hidden");
  } else {
    player2Group.classList.remove("hidden");
  }
}

function updateScreen(gameState) {
  currentGameState = gameState;
  currentSessionId = gameState.sessionId;
  restartBtn.disabled = !currentSessionId;

  var modeLabel = gameState.mode === "PVAI" ? "Player vs AI (PvAI)" : "Player vs Player (PvP)";
  modeText.textContent = "Mode: " + modeLabel;

  var playerXName = gameState.players && gameState.players.X ? gameState.players.X.name : "Player X";
  var playerOName = gameState.players && gameState.players.O ? gameState.players.O.name : "Player O";
  playersText.textContent = "X: " + playerXName + " | O: " + playerOName;

  statusText.textContent = "Status: " + formatStatus(gameState.status);

  var currentPlayer = gameState.players && gameState.players[gameState.currentTurn];
  var turnName = currentPlayer ? currentPlayer.name + " (" + gameState.currentTurn + ")" : gameState.currentTurn;
  turnText.textContent = "Turn: " + turnName;
  sessionText.textContent = "Session: " + gameState.sessionId;

  scoreXText.textContent = "X Wins: " + gameState.scoreboard.xWins;
  scoreOText.textContent = "O Wins: " + gameState.scoreboard.oWins;
  scoreDrawsText.textContent = "Draws: " + gameState.scoreboard.draws;
  scoreTotalText.textContent = "Games Played: " + gameState.scoreboard.finishedGames;

  for (var i = 0; i < cells.length; i++) {
    var cell = cells[i];
    var row = Number(cell.getAttribute("data-row"));
    var col = Number(cell.getAttribute("data-col"));
    var value = gameState.board[row][col];
    cell.textContent = value;
    cell.disabled = isCellDisabled(row, col);
    cell.classList.remove("symbol-x", "symbol-o", "winning-cell");
    if (value === "X") {
      cell.classList.add("symbol-x");
    } else if (value === "O") {
      cell.classList.add("symbol-o");
    }
    var line = gameState.winningLine || [];
    for (var j = 0; j < line.length; j++) {
      if (line[j][0] === row && line[j][1] === col) {
        cell.classList.add("winning-cell");
      }
    }
  }

  if (gameState.status === "IN_PROGRESS") {
    showMessage("Turn: " + gameState.currentTurn + ". Click an empty cell.");
  } else {
    showMessage(formatStatus(gameState.status) + ". Restart to play again.");
  }
}

function handleCreateGame() {
  if (isRequestPending) return;

  var mode = modeSelect.value;
  var player1Name = player1NameInput.value;
  var player1Symbol = player1SymbolSelect.value;
  var player2Name = player2NameInput.value;

  isRequestPending = true;
  showMessage("Creating game...");

  createGame(mode, player1Name, player1Symbol, player2Name).then(function (response) {
    isRequestPending = false;
    if (response.success) {
      updateScreen(response);
    } else {
      showError(response.error);
    }
  });
}

function handleCellClick(event) {
  if (isRequestPending) return;

  var cell = event.target;
  var row = Number(cell.getAttribute("data-row"));
  var col = Number(cell.getAttribute("data-col"));

  if (!currentGameState) {
    showMessage("Please create a game first.");
    return;
  }
  if (isCellDisabled(row, col)) {
    showMessage("That cell is not available.");
    return;
  }

  var symbol = currentGameState.currentTurn;
  isRequestPending = true;
  showMessage("Sending move...");
  submitMove(currentSessionId, symbol, row, col).then(function (response) {
    isRequestPending = false;
    if (response.success) {
      updateScreen(response);
    } else {
      showError(response.error);
    }
  });
}

function handleRestart() {
  if (isRequestPending) return;

  if (!currentSessionId) {
    showMessage("Please create a game first.");
    return;
  }

  isRequestPending = true;
  showMessage("Restarting game...");
  restartGame(currentSessionId).then(function (response) {
    isRequestPending = false;
    if (response.success) {
      updateScreen(response);
      showMessage("Game restarted. Turn: " + response.currentTurn + ".");
    } else {
      showError(response.error);
    }
  });
}

function setup() {
  modeSelect.addEventListener("change", togglePlayer2Input);
  createGameBtn.addEventListener("click", handleCreateGame);
  restartBtn.addEventListener("click", handleRestart);

  for (var i = 0; i < cells.length; i++) {
    cells[i].addEventListener("click", handleCellClick);
  }

  togglePlayer2Input();
  // Show a mock game immediately so the board is easy to review.
  updateScreen(MOCK_DATA.createGameResponse);
  showMessage("Ready. Click an empty cell to make a move.");
}

setup();
