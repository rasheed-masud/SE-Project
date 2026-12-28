// Tic-Tac-Toe — game UI controller
(function () {
  "use strict";

  var SESSION_STORAGE_KEY = "ttt_session_id";

  var currentSessionId = null;
  var currentGameState = null;
  var isRequestPending = false;
  var selectedMode = "PVP";
  var selectedSymbol = "X";
  var lastBoard = null;
  var lastStatus = null;
  var toastTimer = null;
  var popTimers = [];

  function $(id) {
    return document.getElementById(id);
  }

  var setupScreen = $("setupScreen");
  var gameScreen = $("gameScreen");
  var setupForm = $("setupForm");
  var setupCard = $("setupForm");
  var setupHint = $("setupHint");
  var startGameBtn = $("startGameBtn");
  var modeButtons = document.querySelectorAll(".seg-btn");
  var markButtons = document.querySelectorAll(".mark-btn");
  var player1NameInput = $("player1Name");
  var player2NameInput = $("player2Name");
  var player2Field = $("player2Field");
  var player1Label = $("player1Label");
  var markLabel = $("markLabel");
  var player2Label = $("player2Label");

  var newGameBtn = $("newGameBtn");
  var soundToggleBtn = $("soundToggleBtn");
  var soundIcon = $("soundIcon");
  var gameHeading = $("gameHeading");

  var playerXCard = $("playerXCard");
  var playerOCard = $("playerOCard");
  var playerXName = $("playerXName");
  var playerOName = $("playerOName");
  var playerXRole = $("playerXRole");
  var playerORole = $("playerORole");
  var scoreX = $("scoreX");
  var scoreO = $("scoreO");
  var scoreDraws = $("scoreDraws");
  var scoreTotal = $("scoreTotal");
  var modeBadge = $("modeBadge");
  var turnBanner = $("turnBanner");
  var turnText = $("turnText");

  var boardElement = $("board");
  var cells = document.querySelectorAll(".cell");

  var resultOverlay = $("resultOverlay");
  var resultBadge = $("resultBadge");
  var resultTitle = $("resultTitle");
  var resultSubtitle = $("resultSubtitle");
  var playAgainBtn = $("playAgainBtn");
  var resultNewGameBtn = $("resultNewGameBtn");

  var restartBtn = $("restartBtn");
  var changeSetupBtn = $("changeSetupBtn");

  var toast = $("toast");
  var srStatus = $("srStatus");

  function playSound(name) {
    if (window.GameSounds && typeof window.GameSounds.play === "function") {
      window.GameSounds.play(name);
    }
  }

  function vibrateDevice(effect) {
    if (window.GameDevice && typeof window.GameDevice.vibrate === "function") {
      window.GameDevice.vibrate(effect);
    }
  }

  function unlockSound() {
    if (window.GameSounds && typeof window.GameSounds.unlock === "function") {
      window.GameSounds.unlock();
    }
  }

  function syncSoundButton() {
    var muted = window.GameSounds && typeof window.GameSounds.isMuted === "function"
      ? window.GameSounds.isMuted()
      : false;
    soundIcon.textContent = muted ? "🔇" : "🔊";
    soundToggleBtn.setAttribute("aria-pressed", muted ? "false" : "true");
    soundToggleBtn.setAttribute("aria-label", "Sound effects");
    soundToggleBtn.title = muted ? "Sound off" : "Sound on";
  }

  function announce(text) {
    if (srStatus) {
      srStatus.textContent = text;
    }
  }

  function showToast(message, type, duration) {
    if (!message) return;
    toast.textContent = message;
    toast.className = "toast " + (type || "info");
    toast.hidden = false;
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
      toastTimer = null;
    }, duration || (type === "error" ? 4800 : 2800));
  }

  function saveSessionId(sessionId) {
    try {
      if (sessionId) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
      }
    } catch (e) {
      // Ignore storage errors in restricted environments.
    }
  }

  function loadSavedSessionId() {
    try {
      return window.localStorage.getItem(SESSION_STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function clearSavedSessionId() {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (e) {
      // Ignore storage errors in restricted environments.
    }
  }

  function formatPlayerLabel(player) {
    if (!player) return "";
    return player.isComputer ? player.name + " (AI)" : player.name;
  }

  function isCellDisabled(row, col) {
    if (!currentGameState || currentGameState.status !== "IN_PROGRESS") return true;
    if (currentGameState.board[row][col]) return true;
    var currentPlayer = currentGameState.players && currentGameState.players[currentGameState.currentTurn];
    return !!(currentPlayer && currentPlayer.isComputer);
  }

  function syncControlStates() {
    startGameBtn.disabled = isRequestPending;
    newGameBtn.disabled = isRequestPending;
    restartBtn.disabled = isRequestPending || !currentSessionId;
    changeSetupBtn.disabled = isRequestPending;
    playAgainBtn.disabled = isRequestPending || !currentSessionId;
    resultNewGameBtn.disabled = isRequestPending;
    boardElement.classList.toggle("board-busy", isRequestPending);

    var controls = [player1NameInput, player2NameInput];
    for (var c = 0; c < controls.length; c++) {
      controls[c].disabled = isRequestPending;
    }
    for (var m = 0; m < modeButtons.length; m++) {
      modeButtons[m].disabled = isRequestPending;
    }
    for (var k = 0; k < markButtons.length; k++) {
      markButtons[k].disabled = isRequestPending;
    }

    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var row = Number(cell.getAttribute("data-row"));
      var col = Number(cell.getAttribute("data-col"));
      cell.disabled = isRequestPending || isCellDisabled(row, col);
    }
  }

  function setPendingState(pending) {
    isRequestPending = pending;
    syncControlStates();
  }

  function setMode(mode) {
    selectedMode = mode === "PVAI" ? "PVAI" : "PVP";
    for (var i = 0; i < modeButtons.length; i++) {
      var active = modeButtons[i].getAttribute("data-mode") === selectedMode;
      modeButtons[i].classList.toggle("active", active);
      modeButtons[i].setAttribute("aria-checked", active ? "true" : "false");
    }
    var isPvai = selectedMode === "PVAI";
    player2Field.hidden = isPvai;
    player1Label.textContent = isPvai ? "Your Name" : "Player 1 Name";
    markLabel.textContent = isPvai ? "Your Mark" : "Player 1's Mark";
    player2Label.textContent = "Player 2 Name";
    setupHint.textContent = isPvai
      ? "X always moves first. Pick O and the computer opens; every AI reply is automatic."
      : "X always moves first. Complete a row, column, or diagonal to win.";
  }

  function setSymbol(symbol) {
    selectedSymbol = symbol === "O" ? "O" : "X";
    for (var i = 0; i < markButtons.length; i++) {
      var active = markButtons[i].getAttribute("data-symbol") === selectedSymbol;
      markButtons[i].classList.toggle("active", active);
      markButtons[i].setAttribute("aria-checked", active ? "true" : "false");
    }
  }

  function showSetupScreen(focusInput) {
    gameScreen.hidden = true;
    resultOverlay.hidden = true;
    setupScreen.hidden = false;
    syncControlStates();
    if (focusInput) {
      window.setTimeout(function () {
        player1NameInput.focus();
      }, 40);
    }
  }

  function showGameScreen() {
    setupScreen.hidden = true;
    gameScreen.hidden = false;
  }

  function syncFormFromState(state) {
    if (!state) return;
    setMode(state.mode);
    var humanSymbol = "X";
    if (state.mode === "PVAI") {
      var humanPlayer = state.players && state.players.X && state.players.X.isComputer
        ? state.players.O
        : state.players.X;
      if (humanPlayer) {
        humanSymbol = humanPlayer.symbol;
        player1NameInput.value = humanPlayer.isComputer ? "" : humanPlayer.name;
      }
      player2NameInput.value = "";
    } else {
      player1NameInput.value = (state.players && state.players.X && state.players.X.name) || "";
      player2NameInput.value = (state.players && state.players.O && state.players.O.name) || "";
      humanSymbol = "X";
    }
    setSymbol(humanSymbol);
  }

  function resetBoardAnimation() {
    lastBoard = null;
    lastStatus = null;
    for (var i = 0; i < popTimers.length; i++) {
      window.clearTimeout(popTimers[i]);
    }
    popTimers = [];
    for (var c = 0; c < cells.length; c++) {
      cells[c].classList.remove("pop");
    }
  }

  function renderBoard(gameState, animate) {
    var winningLine = gameState.winningLine || [];
    var previousBoard = lastBoard;
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var row = Number(cell.getAttribute("data-row"));
      var col = Number(cell.getAttribute("data-col"));
      var value = gameState.board[row][col];
      var previousValue = previousBoard ? previousBoard[row][col] : value;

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
      if (animate && value && !previousValue) {
        (function (target) {
          target.classList.remove("pop");
          // Restart the CSS animation on rapid consecutive moves.
          void target.offsetWidth;
          target.classList.add("pop");
          popTimers.push(window.setTimeout(function () {
            target.classList.remove("pop");
          }, 340));
        })(cell);
      }
      cell.setAttribute(
        "aria-label",
        "Row " + (row + 1) + ", Column " + (col + 1) + ", " + (value || "empty")
      );
    }
  }

  function renderResult(gameState, announceIt) {
    var isFinished = gameState.status !== "IN_PROGRESS";
    var wasHidden = resultOverlay.hidden;
    if (!isFinished) {
      resultOverlay.hidden = true;
      return;
    }

    var winnerSymbol = gameState.winner;
    var winner = winnerSymbol && gameState.players ? gameState.players[winnerSymbol] : null;
    var winnerIsComputer = !!(winner && winner.isComputer);
    var isPvai = gameState.mode === "PVAI";

    if (gameState.status === "DRAW") {
      resultBadge.textContent = "🤝";
      resultTitle.textContent = "It's a Draw!";
      resultSubtitle.textContent = "Nobody could break through. Go again?";
    } else {
      resultBadge.textContent = "🏆";
      if (winnerIsComputer) {
        resultTitle.textContent = "Computer Wins!";
      } else if (isPvai) {
        resultTitle.textContent = "You Win!";
      } else {
        resultTitle.textContent = (winner ? winner.name : winnerSymbol) + " Wins!";
      }
      resultSubtitle.textContent = "Three in a row with " + winnerSymbol +
        (winner ? " — " + (winnerIsComputer ? "the AI takes the round." : "great play!") : "!");
    }

    resultOverlay.hidden = false;
    if (wasHidden) {
      window.setTimeout(function () {
        if (!resultOverlay.hidden) {
          playAgainBtn.focus();
        }
      }, 50);
    }
    if (announceIt) {
      announce(resultTitle.textContent);
    }
  }

  function playMoveSounds(gameState, previousBoard) {
    if (!previousBoard) return;
    var newCells = [];
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        if (gameState.board[r][c] && !previousBoard[r][c]) {
          newCells.push({ row: r, col: c, symbol: gameState.board[r][c] });
        }
      }
    }
    if (newCells.length === 0) return;

    var isPvai = gameState.mode === "PVAI";
    newCells.forEach(function (move, index) {
      var player = gameState.players && gameState.players[move.symbol];
      var isComputerMove = isPvai && player && player.isComputer;
      var sound = isComputerMove ? "ai" : (move.symbol === "X" ? "placeX" : "placeO");
      if (index === 0) {
        playSound(sound);
      } else {
        window.setTimeout(function () {
          playSound(sound);
        }, 170 * index);
      }
    });
  }

  function updateScreen(gameState, options) {
    options = options || {};
    var previousBoard = lastBoard;
    var previousStatus = lastStatus;

    currentGameState = gameState;
    currentSessionId = gameState.sessionId;
    if (!USE_MOCK_DATA) {
      saveSessionId(currentSessionId);
    }

    var isPvai = gameState.mode === "PVAI";
    var players = gameState.players || {};
    var playerX = players.X;
    var playerO = players.O;
    var xWins = gameState.scoreboard.xWins;
    var oWins = gameState.scoreboard.oWins;
    var draws = gameState.scoreboard.draws;
    var finishedGames = gameState.scoreboard.finishedGames;

    playerXName.textContent = playerX ? playerX.name : "Player 1";
    playerOName.textContent = playerO ? playerO.name : "Player 2";
    playerXRole.textContent = playerX && playerX.isComputer ? "AI" : (isPvai ? "You" : "Human");
    playerORole.textContent = playerO && playerO.isComputer ? "AI" : (isPvai ? "You" : "Human");
    scoreX.textContent = xWins;
    scoreO.textContent = oWins;
    scoreDraws.textContent = draws;
    scoreTotal.textContent = finishedGames;
    modeBadge.textContent = isPvai ? "vs Computer" : "Friends";

    var inProgress = gameState.status === "IN_PROGRESS";
    playerXCard.classList.toggle("active", inProgress && gameState.currentTurn === "X");
    playerOCard.classList.toggle("active", inProgress && gameState.currentTurn === "O");
    playerXCard.classList.toggle("winner", gameState.status === "X_WON");
    playerOCard.classList.toggle("winner", gameState.status === "O_WON");

    turnBanner.classList.remove("win", "draw");
    turnBanner.setAttribute("data-turn", gameState.currentTurn || "X");

    var statusAnnouncement;
    if (inProgress) {
      var currentPlayer = players[gameState.currentTurn];
      var currentLabel = formatPlayerLabel(currentPlayer);
      var currentIsComputer = !!(currentPlayer && currentPlayer.isComputer);
      if (currentIsComputer) {
        turnText.textContent = "Computer is thinking…";
        statusAnnouncement = "Computer's turn";
      } else if (isPvai) {
        turnText.textContent = "Your turn — place " + gameState.currentTurn;
        statusAnnouncement = "Your turn. Place " + gameState.currentTurn + ".";
      } else {
        turnText.textContent = currentLabel + "'s turn — place " + gameState.currentTurn;
        statusAnnouncement = currentLabel + "'s turn. Place " + gameState.currentTurn + ".";
      }
    } else if (gameState.status === "DRAW") {
      turnBanner.classList.add("draw");
      turnText.textContent = "It's a draw — nobody wins this round";
      statusAnnouncement = "Draw. Nobody wins this round.";
    } else {
      turnBanner.classList.add("win");
      var winner = players[gameState.winner];
      var winnerLabel = formatPlayerLabel(winner) || gameState.winner;
      if (winner && winner.isComputer) {
        turnText.textContent = "Computer wins this round";
        statusAnnouncement = "Computer wins this round.";
      } else if (isPvai) {
        turnText.textContent = "You win! Three in a row 🎉";
        statusAnnouncement = "You win!";
      } else {
        turnText.textContent = winnerLabel + " wins! Three in a row 🎉";
        statusAnnouncement = winnerLabel + " wins!";
      }
    }

    var animate = options.animate !== false;
    renderBoard(gameState, animate);
    syncControlStates();
    renderResult(gameState, !options.silent);

    if (!options.silent) {
      announce(statusAnnouncement);
    }

    var isFinished = gameState.status !== "IN_PROGRESS";
    var justFinished = isFinished && (previousStatus === null || previousStatus === "IN_PROGRESS") &&
      !options.silent && !options.suppressOutcomeSound;

    if (!options.suppressMoveSound) {
      playMoveSounds(gameState, previousBoard);
    }

    if (justFinished) {
      var outcomeSound = gameState.status === "DRAW" ? "draw" : "win";
      vibrateDevice(outcomeSound);
      var hasNewMoves = previousBoard && gameState.board.some(function (row, r) {
        return row.some(function (value, c) {
          return value && !previousBoard[r][c];
        });
      });
      if (hasNewMoves) {
        window.setTimeout(function () {
          playSound(outcomeSound);
        }, 260);
      } else {
        playSound(outcomeSound);
      }
    }

    lastBoard = [
      gameState.board[0].slice(),
      gameState.board[1].slice(),
      gameState.board[2].slice()
    ];
    lastStatus = gameState.status;
  }

  function handleApiError(error) {
    playSound("error");
    vibrateDevice("error");
    if (error && error.code === "GAME_NOT_FOUND") {
      clearSavedSessionId();
      currentSessionId = null;
      currentGameState = null;
      resetBoardAnimation();
      showSetupScreen(false);
      showToast("That game session expired. Start a new game.", "error");
      return;
    }
    var message = error && error.message ? error.message : "Something went wrong. Please try again.";
    showToast(message, "error");
    announce(message);
  }

  function runAction(requestFn) {
    if (isRequestPending) return Promise.resolve(null);
    unlockSound();
    setPendingState(true);
    return Promise.resolve()
      .then(requestFn)
      .then(function (response) {
        setPendingState(false);
        if (response && response.success) {
          return response;
        }
        handleApiError(response && response.error);
        return null;
      })
      .catch(function () {
        setPendingState(false);
        handleApiError(null);
        return null;
      });
  }

  function shakeSetupCard() {
    setupCard.classList.remove("shake");
    void setupCard.offsetWidth;
    setupCard.classList.add("shake");
    window.setTimeout(function () {
      setupCard.classList.remove("shake");
    }, 420);
  }

  function handleStartGame(event) {
    if (event) event.preventDefault();
    if (isRequestPending) return;
    unlockSound();

    var mode = selectedMode;
    var player1Name = player1NameInput.value;
    var player1Symbol = selectedSymbol;
    var player2Name = mode === "PVAI" ? "" : player2NameInput.value;

    runAction(function () {
      return createGame(mode, player1Name, player1Symbol, player2Name);
    }).then(function (response) {
      if (!response) {
        shakeSetupCard();
        return;
      }
      resetBoardAnimation();
      showGameScreen();
      updateScreen(response, { animate: false, silent: true });
      playSound("start");
      announce("Game started. " + turnText.textContent);
      gameHeading.focus();
    });
  }

  function handleCellClick(event) {
    if (isRequestPending) return;
    var cell = event.currentTarget;
    var row = Number(cell.getAttribute("data-row"));
    var col = Number(cell.getAttribute("data-col"));

    if (!currentGameState || !currentSessionId) {
      showToast("Start a game first.", "info");
      return;
    }
    if (isCellDisabled(row, col)) {
      return;
    }

    var symbol = currentGameState.currentTurn;
    vibrateDevice("place");
    runAction(function () {
      return submitMove(currentSessionId, symbol, row, col);
    }).then(function (response) {
      if (response) {
        updateScreen(response);
      }
    });
  }

  function handleRestart() {
    if (isRequestPending || !currentSessionId) return;
    unlockSound();
    resultOverlay.hidden = true;
    runAction(function () {
      return restartGame(currentSessionId);
    }).then(function (response) {
      if (!response) {
        if (currentGameState) {
          renderResult(currentGameState, false);
        }
        return;
      }
      updateScreen(response, { silent: true, suppressMoveSound: true, suppressOutcomeSound: true });
      playSound("start");
      announce("New round. " + turnText.textContent);
      gameHeading.focus();
    });
  }

  function goToSetup() {
    if (isRequestPending) return;
    resultOverlay.hidden = true;
    if (currentGameState) {
      syncFormFromState(currentGameState);
    }
    resetBoardAnimation();
    showSetupScreen(true);
  }

  function handleModeClick(event) {
    unlockSound();
    playSound("click");
    vibrateDevice("tap");
    setMode(event.currentTarget.getAttribute("data-mode"));
  }

  function handleMarkClick(event) {
    unlockSound();
    playSound("click");
    vibrateDevice("tap");
    setSymbol(event.currentTarget.getAttribute("data-symbol"));
  }

  function handleSoundToggle() {
    if (!window.GameSounds || typeof window.GameSounds.toggle !== "function") return;
    window.GameSounds.toggle();
    syncSoundButton();
    if (!window.GameSounds.isMuted()) {
      unlockSound();
      playSound("click");
    }
    announce(window.GameSounds.isMuted() ? "Sound effects muted." : "Sound effects on.");
  }

  function restoreLiveSession() {
    var savedSessionId = loadSavedSessionId();
    if (!savedSessionId) {
      showSetupScreen(false);
      return;
    }

    setPendingState(true);
    getGameState(savedSessionId)
      .then(function (response) {
        setPendingState(false);
        if (response && response.success) {
          resetBoardAnimation();
          showGameScreen();
          updateScreen(response, { animate: false, silent: true });
          showToast("Welcome back — your game was restored.", "info", 2200);
        } else {
          if (response && response.error && response.error.code === "GAME_NOT_FOUND") {
            clearSavedSessionId();
            showToast("Your previous game expired. Start a new game.", "info");
          } else if (response && response.error && response.error.message) {
            showToast(response.error.message, "error");
          }
          showSetupScreen(true);
        }
      })
      .catch(function () {
        setPendingState(false);
        showSetupScreen(true);
      });
  }

  function setup() {
    setupForm.addEventListener("submit", handleStartGame);
    for (var i = 0; i < modeButtons.length; i++) {
      modeButtons[i].addEventListener("click", handleModeClick);
    }
    for (var j = 0; j < markButtons.length; j++) {
      markButtons[j].addEventListener("click", handleMarkClick);
    }
    for (var k = 0; k < cells.length; k++) {
      cells[k].addEventListener("click", handleCellClick);
    }

    restartBtn.addEventListener("click", handleRestart);
    playAgainBtn.addEventListener("click", handleRestart);
    changeSetupBtn.addEventListener("click", goToSetup);
    resultNewGameBtn.addEventListener("click", goToSetup);
    newGameBtn.addEventListener("click", goToSetup);
    soundToggleBtn.addEventListener("click", handleSoundToggle);

    document.addEventListener("pointerdown", unlockSound, { once: true });
    document.addEventListener("keydown", unlockSound, { once: true });

    if (window.GameDevice && typeof window.GameDevice.init === "function") {
      window.GameDevice.init({
        isGameActive: function () {
          return !gameScreen.hidden && resultOverlay.hidden;
        },
        getCells: function () {
          return cells;
        },
        onCellShortcut: function (row, col) {
          for (var i = 0; i < cells.length; i++) {
            if (Number(cells[i].getAttribute("data-row")) === row &&
                Number(cells[i].getAttribute("data-col")) === col) {
              if (!cells[i].disabled) {
                cells[i].click();
              }
              return;
            }
          }
        },
        onRestart: handleRestart,
        onNewGame: goToSetup,
        onToggleSound: handleSoundToggle
      });
    }

    syncSoundButton();
    setMode("PVP");
    setSymbol("X");

    if (!USE_MOCK_DATA) {
      restoreLiveSession();
    } else {
      showSetupScreen(false);
    }
  }

  setup();
})();
