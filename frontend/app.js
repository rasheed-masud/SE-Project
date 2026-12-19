var currentSessionId = null;
var currentGameState = null;

var modeSelect = document.getElementById("mode");
var player1NameInput = document.getElementById("player1Name");
var player1SymbolSelect = document.getElementById("player1Symbol");
var player2NameInput = document.getElementById("player2Name");
var createGameBtn = document.getElementById("createGameBtn");
var restartBtn = document.getElementById("restartBtn");

var statusText = document.getElementById("statusText");
var turnText = document.getElementById("turnText");
var sessionText = document.getElementById("sessionText");
var messageText = document.getElementById("messageText");

var scoreXText = document.getElementById("scoreX");
var scoreOText = document.getElementById("scoreO");
var scoreDrawsText = document.getElementById("scoreDraws");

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

function updateScreen(gameState) {
  currentGameState = gameState;
  currentSessionId = gameState.sessionId;

  statusText.textContent = "Status: " + gameState.status;
  turnText.textContent = "Turn: " + gameState.currentTurn;
  sessionText.textContent = "Session: " + gameState.sessionId;

  scoreXText.textContent = "X Wins: " + gameState.scoreboard.xWins;
  scoreOText.textContent = "O Wins: " + gameState.scoreboard.oWins;
  scoreDrawsText.textContent = "Draws: " + gameState.scoreboard.draws;

  for (var i = 0; i < cells.length; i++) {
    var cell = cells[i];
    var row = Number(cell.getAttribute("data-row"));
    var col = Number(cell.getAttribute("data-col"));
    var value = gameState.board[row][col];
    cell.textContent = value;
  }

  showMessage("Game loaded. (Day 1 setup: using mock data)");
}

function handleCreateGame() {
  var mode = modeSelect.value;
  var player1Name = player1NameInput.value;
  var player1Symbol = player1SymbolSelect.value;
  var player2Name = player2NameInput.value;

  showMessage("Creating game...");

  createGame(mode, player1Name, player1Symbol, player2Name).then(function (response) {
    if (response.success) {
      updateScreen(response);
    } else {
      showError(response.error);
    }
  });
}

function handleCellClick(event) {
  var cell = event.target;
  var row = Number(cell.getAttribute("data-row"));
  var col = Number(cell.getAttribute("data-col"));

  if (!currentGameState) {
    showMessage("Please create a game first.");
    return;
  }

  // Day 1: just show which cell was clicked. Real submitMove hookup comes on Day 5.
  showMessage("Cell clicked: row " + row + ", col " + col + ". (Move API will be connected on Day 5)");
}

function handleRestart() {
  if (!currentSessionId) {
    showMessage("Please create a game first.");
    return;
  }

  // Day 1: simple placeholder. Real restart hookup comes on Day 5.
  showMessage("Restart will be connected on Day 5. (Session: " + currentSessionId + ")");
}

function setup() {
  createGameBtn.addEventListener("click", handleCreateGame);
  restartBtn.addEventListener("click", handleRestart);

  for (var i = 0; i < cells.length; i++) {
    cells[i].addEventListener("click", handleCellClick);
  }

  // Show mock state on page load so Day 1 setup is easy to see.
  showMessage("Ready. Mock mode is ON. Click 'Create Game' to test the mock API.");
}

setup();
