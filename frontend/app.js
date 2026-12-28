var currentSessionId = null;
var currentGameState = null;
var isRequestPending = false;

var modeSelect = document.getElementById("mode");
var player1NameInput = document.getElementById("player1Name");
var player1SymbolSelect = document.getElementById("player1Symbol");
var player2Group = document.getElementById("player2Group");
var player2NameInput = document.getElementById("player2Name");
var createGameBtn = document.getElementById("createGameBtn");
var configurePlayersBtn = document.getElementById("configurePlayersBtn");
var refreshStateBtn = document.getElementById("refreshStateBtn");
var restartBtn = document.getElementById("restartBtn");

var modeText = document.getElementById("modeText");
var playersText = document.getElementById("playersText");
var statusText = document.getElementById("statusText");
var turnText = document.getElementById("turnText");
var winnerText = document.getElementById("winnerText");
var sessionText = document.getElementById("sessionText");
var messageText = document.getElementById("messageText");

var scoreXText = document.getElementById("scoreX");
var scoreOText = document.getElementById("scoreO");
var scoreDrawsText = document.getElementById("scoreDraws");
var scoreTotalText = document.getElementById("scoreTotal");

var boardElement = document.getElementById("board");
var cells = document.querySelectorAll(".cell");

function syncControlStates() {
  createGameBtn.disabled = isRequestPending;
  configurePlayersBtn.disabled = isRequestPending || !currentSessionId;
  refreshStateBtn.disabled = isRequestPending || !currentSessionId;
  restartBtn.disabled = isRequestPending || !currentSessionId;

  for (var i = 0; i < cells.length; i++) {
    var cell = cells[i];
    var row = Number(cell.getAttribute("data-row"));
    var col = Number(cell.getAttribute("data-col"));
    cell.disabled = isRequestPending || isCellDisabled(row, col);
  }
}

function setPendingState(pending) {
  isRequestPending = pending;
  boardElement.classList.toggle("board-busy", pending);
  syncControlStates();
}

function showMessage(text) {
  messageText.classList.remove("message-error");
  messageText.textContent = text;
}

function clearSavedSessionId() {
  try {
    window.localStorage.removeItem("ttt_session_id");
  } catch (e) {
    // Ignore storage errors in restricted environments
  }
}

function showError(errorObject) {
  messageText.classList.add("message-error");
  if (errorObject && errorObject.code === "GAME_NOT_FOUND") {
    clearSavedSessionId();
  }
  if (errorObject && errorObject.message) {
    var prefix = errorObject.code ? "Error [" + errorObject.code + "]: " : "Error: ";
    messageText.textContent = prefix + errorObject.message;
  } else {
    messageText.textContent = "Error: Something went wrong.";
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
  player2Group.classList.toggle("hidden", modeSelect.value === "PVAI");
}

function formatPlayerLabel(player, fallbackName) {
  if (!player) return fallbackName;
  return player.isComputer ? player.name + " (AI)" : player.name;
}

function formatSessionId(sessionId) {
  if (!sessionId || sessionId.length <= 12) return sessionId || "-";
  return sessionId.slice(0, 8) + "...";
}

function saveSessionId(sessionId) {
  try {
    if (sessionId) {
      window.localStorage.setItem("ttt_session_id", sessionId);
    }
  } catch (e) {
    // Ignore storage errors in restricted environments
  }
}

function loadSavedSessionId() {
  try {
    return window.localStorage.getItem("ttt_session_id");
  } catch (e) {
    return null;
  }
}

function updateScreen(gameState) {
  currentGameState = gameState;
  currentSessionId = gameState.sessionId;
  if (!USE_MOCK_DATA) {
    saveSessionId(currentSessionId);
  }

  var modeLabel = gameState.mode === "PVAI" ? "Player vs AI (PvAI)" : "Player vs Player (PvP)";
  modeText.textContent = "Mode: " + modeLabel;

  var playerXName = formatPlayerLabel(gameState.players && gameState.players.X, "Player X");
  var playerOName = formatPlayerLabel(gameState.players && gameState.players.O, "Player O");
  playersText.textContent = "X: " + playerXName + " | O: " + playerOName;

  statusText.textContent = "Status: " + formatStatus(gameState.status);

  var currentPlayer = gameState.players && gameState.players[gameState.currentTurn];
  var turnName = currentPlayer ? formatPlayerLabel(currentPlayer, gameState.currentTurn) + " (" + gameState.currentTurn + ")" : gameState.currentTurn;
  turnText.textContent = "Turn: " + turnName;

  if (gameState.winner && gameState.players && gameState.players[gameState.winner]) {
    winnerText.textContent = "Winner: " + formatPlayerLabel(gameState.players[gameState.winner], gameState.winner) + " (" + gameState.winner + ")";
  } else {
    winnerText.textContent = "Winner: -";
  }

  sessionText.textContent = "Session: " + formatSessionId(gameState.sessionId);
  sessionText.title = gameState.sessionId;

  var scoreXName = (gameState.players && gameState.players.X && gameState.players.X.name) || "X";
  var scoreOName = (gameState.players && gameState.players.O && gameState.players.O.name) || "O";
  scoreXText.textContent = "X Wins (" + scoreXName + "): " + gameState.scoreboard.xWins;
  scoreOText.textContent = "O Wins (" + scoreOName + "): " + gameState.scoreboard.oWins;
  scoreDrawsText.textContent = "Draws: " + gameState.scoreboard.draws;
  scoreTotalText.textContent = "Games Played: " + gameState.scoreboard.finishedGames;

  var winningLine = gameState.winningLine || [];
  for (var i = 0; i < cells.length; i++) {
    var cell = cells[i];
    var row = Number(cell.getAttribute("data-row"));
    var col = Number(cell.getAttribute("data-col"));
    var value = gameState.board[row][col];
    cell.textContent = value;
    cell.classList.remove("symbol-x", "symbol-o", "winning-cell");
    if (value === "X") {
      cell.classList.add("symbol-x");
    } else if (value === "O") {
      cell.classList.add("symbol-o");
    }
    for (var j = 0; j < winningLine.length; j++) {
      if (winningLine[j][0] === row && winningLine[j][1] === col) {
        cell.classList.add("winning-cell");
      }
    }
    cell.setAttribute(
      "aria-label",
      "Row " + (row + 1) + ", Column " + (col + 1) + ", " + (value ? value : "empty")
    );
  }

  syncControlStates();

  if (gameState.status === "IN_PROGRESS") {
    showMessage("Turn: " + gameState.currentTurn + ". Click an empty cell.");
  } else {
    showMessage(formatStatus(gameState.status) + ". Restart to play again.");
  }
}

function runAction(loadingMessage, requestFn, onSuccess) {
  if (isRequestPending) return;
  setPendingState(true);
  showMessage(loadingMessage);

  Promise.resolve()
    .then(requestFn)
    .then(function (response) {
      setPendingState(false);
      if (response && response.success) {
        updateScreen(response);
        if (onSuccess) {
          onSuccess(response);
        }
      } else {
        showError(response && response.error);
      }
    })
    .catch(function () {
      setPendingState(false);
      showError(null);
    });
}

function handleCreateGame() {
  var mode = modeSelect.value;
  var player1Name = player1NameInput.value;
  var player1Symbol = player1SymbolSelect.value;
  var player2Name = mode === "PVAI" ? "" : player2NameInput.value;

  runAction("Creating game...", function () {
    return createGame(mode, player1Name, player1Symbol, player2Name);
  });
}

function handleConfigurePlayers() {
  if (!currentSessionId) {
    showMessage("Please create a game first.");
    return;
  }

  var player1Name = player1NameInput.value;
  var player1Symbol = player1SymbolSelect.value;
  var sessionMode = currentGameState ? currentGameState.mode : modeSelect.value;
  var player2Name = sessionMode === "PVAI" ? "" : player2NameInput.value;

  runAction("Updating players...", function () {
    return configurePlayers(currentSessionId, player1Name, player1Symbol, player2Name);
  }, function (response) {
    showMessage("Players updated for session " + response.sessionId + ".");
  });
}

function handleRefreshState() {
  if (!currentSessionId) {
    showMessage("Please create a game first.");
    return;
  }

  runAction("Refreshing game state...", function () {
    return getGameState(currentSessionId);
  }, function (response) {
    showMessage("State synced for session " + response.sessionId + ".");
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
  runAction("Sending move...", function () {
    return submitMove(currentSessionId, symbol, row, col);
  });
}

function handleRestart() {
  if (!currentSessionId) {
    showMessage("Please create a game first.");
    return;
  }

  runAction("Restarting game...", function () {
    return restartGame(currentSessionId);
  }, function (response) {
    showMessage("Game restarted. Turn: " + response.currentTurn + ".");
  });
}

function setup() {
  modeSelect.addEventListener("change", togglePlayer2Input);
  createGameBtn.addEventListener("click", handleCreateGame);
  configurePlayersBtn.addEventListener("click", handleConfigurePlayers);
  refreshStateBtn.addEventListener("click", handleRefreshState);
  restartBtn.addEventListener("click", handleRestart);

  for (var i = 0; i < cells.length; i++) {
    cells[i].addEventListener("click", handleCellClick);
  }

  togglePlayer2Input();

  if (!USE_MOCK_DATA) {
    var savedSessionId = loadSavedSessionId();
    if (savedSessionId) {
      getGameState(savedSessionId)
        .then(function (response) {
          if (response && response.success) {
            updateScreen(response);
            showMessage("Restored session " + response.sessionId + ".");
          } else {
            if (response && response.error && response.error.code === "GAME_NOT_FOUND") {
              clearSavedSessionId();
            }
            showMessage("Ready. Create a new game to begin.");
          }
        })
        .catch(function () {
          showMessage("Ready. Create a new game to begin.");
        });
      return;
    }
    showMessage("Ready. Create a new game to begin.");
    return;
  }

  // Show a mock game immediately so the board is easy to review offline.
  updateScreen(MOCK_DATA.createGameResponse);
  showMessage("Ready. Click an empty cell to make a move.");
}

setup();
