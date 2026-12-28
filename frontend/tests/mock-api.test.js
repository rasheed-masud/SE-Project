"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const FRONTEND_DIR = path.join(__dirname, "..");

function loadMockApi(overrides) {
  const context = {
    window: { location: { search: "" } },
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    AbortController: AbortController,
    fetch: function () {
      throw new Error("fetch must not be called in mock mode");
    }
  };
  if (overrides) {
    Object.assign(context, overrides);
  }
  vm.createContext(context);
  const files = ["mock-data.js", "api.js"];
  for (const file of files) {
    const code = fs.readFileSync(path.join(FRONTEND_DIR, file), "utf8");
    vm.runInContext(code, context, { filename: file });
  }
  return context;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function boardFrom(rows) {
  return rows.map(function (row) {
    return row.split("").map(function (ch) {
      return ch === "." ? "" : ch;
    });
  });
}

function countSymbol(board, symbol) {
  let count = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === symbol) count++;
    }
  }
  return count;
}

function winnerOf(board) {
  const lines = [
    [[0, 0], [0, 1], [0, 2]],
    [[1, 0], [1, 1], [1, 2]],
    [[2, 0], [2, 1], [2, 2]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 1], [1, 1], [2, 1]],
    [[0, 2], [1, 2], [2, 2]],
    [[0, 0], [1, 1], [2, 2]],
    [[0, 2], [1, 1], [2, 0]]
  ];
  for (const line of lines) {
    const a = board[line[0][0]][line[0][1]];
    const b = board[line[1][0]][line[1][1]];
    const c = board[line[2][0]][line[2][1]];
    if (a && a === b && b === c) return a;
  }
  if (board.every(function (row) { return row.every(function (cell) { return cell; }); })) {
    return "DRAW";
  }
  return null;
}

function exploreAllHumanLines(api, board, aiSymbol, turn, state) {
  const outcome = winnerOf(board);
  if (outcome) {
    state.leaves++;
    const humanSymbol = aiSymbol === "X" ? "O" : "X";
    assert.notEqual(outcome, humanSymbol, "AI lost as " + aiSymbol + " on " + JSON.stringify(board));
    return;
  }
  if (turn === aiSymbol) {
    const move = plain(api.chooseMockAiMove(board, aiSymbol));
    assert.ok(move, "AI must return a move while the game is in progress");
    assert.equal(board[move[0]][move[1]], "", "AI must choose an empty cell");
    const next = board.map(function (row) { return row.slice(); });
    next[move[0]][move[1]] = aiSymbol;
    exploreAllHumanLines(api, next, aiSymbol, turn === "X" ? "O" : "X", state);
    return;
  }
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (board[r][c] === "") {
        const next = board.map(function (row) { return row.slice(); });
        next[r][c] = turn;
        exploreAllHumanLines(api, next, aiSymbol, turn === "X" ? "O" : "X", state);
      }
    }
  }
}

test("createGame validates mode and player fields", async function () {
  const api = loadMockApi();

  const badMode = plain(await api.createGame("chess", "Alice", "X", "Bob"));
  assert.equal(badMode.success, false);
  assert.equal(badMode.error.code, "INVALID_MODE");
  assert.equal(badMode.error.status, 400);

  const missingMode = plain(await api.createGame(undefined, "Alice", "X", "Bob"));
  assert.equal(missingMode.error.code, "INVALID_MODE");

  const numericMode = plain(await api.createGame(42, "Alice", "X", "Bob"));
  assert.equal(numericMode.error.code, "MALFORMED_REQUEST");

  const badSymbol = plain(await api.createGame("PVP", "Alice", "Z", "Bob"));
  assert.equal(badSymbol.error.code, "INVALID_SYMBOL");

  const badName = plain(await api.createGame("PVP", "Alice!", "X", "Bob"));
  assert.equal(badName.error.code, "INVALID_NAME");

  const longName = plain(await api.createGame("PVP", "a".repeat(21), "X", "Bob"));
  assert.equal(longName.error.code, "INVALID_NAME");

  const duplicate = plain(await api.createGame("PVP", "Alice", "X", "alice"));
  assert.equal(duplicate.error.code, "INVALID_NAME");

  const numericName = plain(await api.createGame("PVP", 5, "X", "Bob"));
  assert.equal(numericName.error.code, "MALFORMED_REQUEST");

  const ok = plain(await api.createGame("PvP", "Alice", "X", "Bob"));
  assert.equal(ok.success, true);
  assert.equal(ok.mode, "PVP");
  assert.equal(ok.status, "IN_PROGRESS");
  assert.equal(ok.currentTurn, "X");
  assert.equal(ok.players.X.name, "Alice");
  assert.equal(ok.players.O.name, "Bob");
});

test("createGame handles symbol swap, defaults, and PVAI computer player", async function () {
  const api = loadMockApi();

  const swapped = plain(await api.createGame("PVP", "Alice", "O", "Bob"));
  assert.equal(swapped.players.X.name, "Bob");
  assert.equal(swapped.players.O.name, "Alice");
  assert.equal(swapped.players.X.isComputer, false);

  const defaults = plain(await api.createGame("PVP", "", "", ""));
  assert.equal(defaults.players.X.name, "Player 1");
  assert.equal(defaults.players.O.name, "Player 2");

  const pvai = plain(await api.createGame("PVAI", "Alice", "X", "ignored"));
  assert.equal(pvai.mode, "PVAI");
  assert.equal(pvai.players.X.isComputer, false);
  assert.equal(pvai.players.O.name, "Computer");
  assert.equal(pvai.players.O.isComputer, true);
  assert.equal(countSymbol(pvai.board, "X"), 0);

  const pvaiHumanO = plain(await api.createGame("PVAI", "Alice", "O", ""));
  assert.equal(pvaiHumanO.players.X.isComputer, true);
  assert.equal(pvaiHumanO.players.O.name, "Alice");
  assert.equal(pvaiHumanO.board[0][0], "X");
  assert.equal(pvaiHumanO.currentTurn, "O");
  assert.equal(countSymbol(pvaiHumanO.board, "X"), 1);

  const ignoredP2 = plain(await api.createGame("PVAI", "Alice", "X", "Bad Name!"));
  assert.equal(ignoredP2.success, true);
  assert.equal(ignoredP2.players.X.name, "Alice");
  assert.equal(ignoredP2.players.O.name, "Computer");
  assert.equal(ignoredP2.players.O.isComputer, true);
});

test("submitMove plays, enforces rules, and returns exact error codes", async function () {
  const api = loadMockApi();
  const created = plain(await api.createGame("PVP", "Alice", "X", "Bob"));
  const id = created.sessionId;

  const first = plain(await api.submitMove(id, "X", 0, 0));
  assert.equal(first.success, true);
  assert.equal(first.board[0][0], "X");
  assert.equal(first.currentTurn, "O");
  assert.equal(first.scoreboard.finishedGames, 0);

  const wrongTurn = plain(await api.submitMove(id, "X", 1, 1));
  assert.equal(wrongTurn.error.code, "NOT_YOUR_TURN");
  assert.equal(wrongTurn.error.status, 409);

  const occupied = plain(await api.submitMove(id, "O", 0, 0));
  assert.equal(occupied.error.code, "CELL_OCCUPIED");
  assert.equal(occupied.error.status, 409);

  const outOfRange = plain(await api.submitMove(id, "O", 3, 0));
  assert.equal(outOfRange.error.code, "CELL_OUT_OF_RANGE");
  assert.equal(outOfRange.error.status, 400);

  const badRow = plain(await api.submitMove(id, "O", "abc", 1));
  assert.equal(badRow.error.code, "MALFORMED_REQUEST");

  const fractionalRow = plain(await api.submitMove(id, "O", 1.5, 1));
  assert.equal(fractionalRow.error.code, "MALFORMED_REQUEST");

  const missingSymbol = plain(await api.submitMove(id, undefined, 1, 1));
  assert.equal(missingSymbol.error.code, "MALFORMED_REQUEST");

  const numericSymbol = plain(await api.submitMove(id, 1, 1, 1));
  assert.equal(numericSymbol.error.code, "MALFORMED_REQUEST");

  const invalidSymbol = plain(await api.submitMove(id, "Z", 1, 1));
  assert.equal(invalidSymbol.error.code, "INVALID_SYMBOL");

  const unknownSession = plain(await api.submitMove("nope", "O", 1, 1));
  assert.equal(unknownSession.error.code, "GAME_NOT_FOUND");
  assert.equal(unknownSession.error.status, 404);

  await api.submitMove(id, "O", 1, 0);
  await api.submitMove(id, "X", 0, 1);
  await api.submitMove(id, "O", 1, 1);
  const won = plain(await api.submitMove(id, "X", 0, 2));
  assert.equal(won.status, "X_WON");
  assert.equal(won.winner, "X");
  assert.deepEqual(won.winningLine, [[0, 0], [0, 1], [0, 2]]);
  assert.equal(won.scoreboard.xWins, 1);
  assert.equal(won.scoreboard.finishedGames, 1);

  const afterWin = plain(await api.submitMove(id, "O", 2, 2));
  assert.equal(afterWin.error.code, "GAME_ALREADY_FINISHED");
});

test("mock AI replies automatically in PVAI mode", async function () {
  const api = loadMockApi();
  const created = plain(await api.createGame("PVAI", "Alice", "X", ""));
  const id = created.sessionId;

  const moved = plain(await api.submitMove(id, "X", 0, 0));
  assert.equal(moved.success, true);
  assert.equal(moved.board[0][0], "X");
  assert.equal(moved.board[1][1], "O");
  assert.equal(countSymbol(moved.board, "X"), 1);
  assert.equal(countSymbol(moved.board, "O"), 1);
  assert.equal(moved.currentTurn, "X");
  assert.equal(moved.status, "IN_PROGRESS");

  const humanO = plain(await api.createGame("PVAI", "Alice", "O", ""));
  const idO = humanO.sessionId;
  const reply = plain(await api.submitMove(idO, "O", 0, 1));
  assert.equal(reply.success, true);
  assert.equal(reply.board[0][1], "O");
  assert.equal(countSymbol(reply.board, "X"), 2);
  assert.equal(countSymbol(reply.board, "O"), 1);
  assert.equal(reply.currentTurn, "O");
});

test("restart, getState, and configurePlayers preserve state like the backend", async function () {
  const api = loadMockApi();
  const created = plain(await api.createGame("PVP", "Alice", "X", "Bob"));
  const id = created.sessionId;

  const configured = plain(await api.configurePlayers(id, "Carol", "O", "Dave"));
  assert.equal(configured.success, true);
  assert.equal(configured.players.X.name, "Dave");
  assert.equal(configured.players.O.name, "Carol");
  assert.equal(configured.currentTurn, "X");
  assert.equal(configured.scoreboard.finishedGames, 0);

  const badConfigure = plain(await api.configurePlayers(id, "Carol!", "X", "Dave"));
  assert.equal(badConfigure.error.code, "INVALID_NAME");

  await api.submitMove(id, "X", 0, 0);
  const afterMove = plain(await api.configurePlayers(id, "Eve", "X", "Frank"));
  assert.equal(afterMove.error.code, "GAME_ALREADY_STARTED");

  const restarted = plain(await api.restartGame(id));
  assert.equal(restarted.success, true);
  assert.equal(restarted.sessionId, id);
  assert.equal(restarted.status, "IN_PROGRESS");
  assert.equal(restarted.currentTurn, "X");
  assert.deepEqual(restarted.players, configured.players);
  assert.equal(countSymbol(restarted.board, "O"), 0);

  const synced = plain(await api.getGameState(id));
  assert.equal(synced.success, true);
  assert.equal(synced.sessionId, id);

  const missingState = plain(await api.getGameState("nope"));
  assert.equal(missingState.error.code, "GAME_NOT_FOUND");

  const missingRestart = plain(await api.restartGame("nope"));
  assert.equal(missingRestart.error.code, "GAME_NOT_FOUND");

  const pvai = plain(await api.createGame("PVAI", "Alice", "O", ""));
  const blockedConfig = plain(await api.configurePlayers(pvai.sessionId, "Bob", "O", ""));
  assert.equal(blockedConfig.error.code, "GAME_ALREADY_STARTED");
  const pvaiRestart = plain(await api.restartGame(pvai.sessionId));
  assert.equal(pvaiRestart.success, true);
  assert.equal(pvaiRestart.board[0][0], "X");
  assert.equal(pvaiRestart.currentTurn, "O");

  const pvaiFresh = plain(await api.createGame("PVAI", "Alice", "X", ""));
  const pvaiConfigured = plain(await api.configurePlayers(pvaiFresh.sessionId, "Bob", "O", "Bad Name!"));
  assert.equal(pvaiConfigured.success, true);
  assert.equal(pvaiConfigured.players.X.name, "Computer");
  assert.equal(pvaiConfigured.players.X.isComputer, true);
  assert.equal(pvaiConfigured.players.O.name, "Bob");
  assert.equal(pvaiConfigured.board[0][0], "X");
  assert.equal(pvaiConfigured.currentTurn, "O");
});

test("draws and wins are recorded on the mock scoreboard across restarts", async function () {
  const api = loadMockApi();
  const created = plain(await api.createGame("PVP", "Alice", "X", "Bob"));
  const id = created.sessionId;

  const moves = [
    ["X", 0, 0], ["O", 0, 1], ["X", 0, 2],
    ["O", 1, 1], ["X", 1, 0], ["O", 1, 2],
    ["X", 2, 1], ["O", 2, 0], ["X", 2, 2]
  ];
  let state = null;
  for (const move of moves) {
    state = plain(await api.submitMove(id, move[0], move[1], move[2]));
  }
  assert.equal(state.status, "DRAW");
  assert.equal(state.winner, null);
  assert.equal(state.winningLine, null);
  assert.equal(state.scoreboard.draws, 1);
  assert.equal(state.scoreboard.finishedGames, 1);

  const restarted = plain(await api.restartGame(id));
  assert.equal(restarted.scoreboard.draws, 1);
  assert.equal(restarted.scoreboard.finishedGames, 1);
  assert.equal(restarted.status, "IN_PROGRESS");
});

test("mock AI mirrors backend winning/blocking choices and never loses", function () {
  const api = loadMockApi();

  const winBoard = boardFrom(["XX.", "OO.", "..."]);
  assert.deepEqual(plain(api.chooseMockAiMove(winBoard, "X")), [0, 2]);

  const blockBoard = boardFrom(["OO.", ".X.", "..X"]);
  assert.deepEqual(plain(api.chooseMockAiMove(blockBoard, "X")), [0, 2]);

  const empty = boardFrom(["...", "...", "..."]);
  assert.deepEqual(plain(api.chooseMockAiMove(empty, "X")), [0, 0]);
  assert.deepEqual(plain(api.chooseMockAiMove(empty, "O")), [0, 0]);

  const xCenter = boardFrom(["...", ".X.", "..."]);
  assert.deepEqual(plain(api.chooseMockAiMove(xCenter, "O")), [0, 0]);

  const xCorner = boardFrom(["X..", "...", "..."]);
  assert.deepEqual(plain(api.chooseMockAiMove(xCorner, "O")), [1, 1]);

  for (const aiSymbol of ["X", "O"]) {
    const state = { leaves: 0 };
    exploreAllHumanLines(api, empty, aiSymbol, "X", state);
    assert.ok(state.leaves > 0, "exhaustive search should visit terminal positions");
  }
});

test("live mode reports timeout and network errors cleanly", async function () {
  const api = loadMockApi({
    setTimeout: setTimeout,
    clearTimeout: clearTimeout
  });
  api.setUseMockData(false);
  api.REQUEST_TIMEOUT_MS = 25;
  api.fetch = function (url, options) {
    return new Promise(function (resolve, reject) {
      options.signal.addEventListener("abort", function () {
        const error = new Error("aborted");
        error.name = "AbortError";
        reject(error);
      });
    });
  };
  const timeoutResponse = plain(await api.sendApiRequest("/api/createGame", {}));
  assert.equal(timeoutResponse.success, false);
  assert.equal(timeoutResponse.error.code, "TIMEOUT");
  assert.equal(timeoutResponse.error.status, 0);

  api.fetch = function () {
    return Promise.reject(new TypeError("Failed to fetch"));
  };
  const networkResponse = plain(await api.sendApiRequest("/api/createGame", {}));
  assert.equal(networkResponse.success, false);
  assert.equal(networkResponse.error.code, "NETWORK_ERROR");

  api.fetch = function () {
    return Promise.resolve({
      status: 200,
      text: function () { return Promise.resolve("not json"); }
    });
  };
  const badResponse = plain(await api.sendApiRequest("/api/createGame", {}));
  assert.equal(badResponse.success, false);
  assert.equal(badResponse.error.code, "BAD_RESPONSE");
  assert.equal(badResponse.error.status, 200);

  api.fetch = function () {
    return Promise.resolve({
      status: 400,
      text: function () { return Promise.resolve("{\"success\":false}"); }
    });
  };
  const passthrough = plain(await api.sendApiRequest("/api/createGame", {}));
  assert.equal(passthrough.success, false);
});

test("live API base URL can be configured for deployment", async function () {
  const configured = loadMockApi({
    window: {
      location: { search: "" },
      TTT_API_BASE_URL: "https://api.example.com/"
    }
  });
  assert.equal(configured.API_BASE_URL, "https://api.example.com/");

  const viaQuery = loadMockApi({
    window: {
      location: { search: "?live=1&api=https%3A%2F%2Fapi.example.com%2Fv1" }
    },
    fetch: function (url) {
      return Promise.resolve({
        status: 200,
        text: function () {
          return Promise.resolve(JSON.stringify({ success: true, url: url }));
        }
      });
    }
  });
  assert.equal(viaQuery.USE_MOCK_DATA, false);
  const response = plain(await viaQuery.getGameState("session-1"));
  assert.equal(response.success, true);
  assert.equal(response.url, "https://api.example.com/v1/api/getState");
});
