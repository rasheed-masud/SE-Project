package tictactoe.test;

import tictactoe.ai.AIOpponent;
import tictactoe.api.GameService;
import tictactoe.engine.GameRulesEngine;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.GameMode;
import tictactoe.model.GameSession;
import tictactoe.model.GameStatus;
import tictactoe.model.Player;
import tictactoe.model.Symbol;
import tictactoe.store.SessionStore;

public class GameServiceTest {
    public static void main(String[] args) {
        testCreateGameDefaultsAndSymbolSwap();
        testCreateGameValidation();
        testPvaiHumanMovesFirst();
        testPvaiAiOpensWhenHumanIsO();
        testPvaiIgnoresPlayer2Name();
        testConfigurePlayers();
        testConfigurePlayersRejectsAfterMove();
        testSubmitMoveValidation();
        testScoreboardAcrossRestartAndDraw();
        testRestartResetsBoardAndKeepsScoreboard();
        testGetStateMissingSession();
        System.out.println("All GameService tests passed!");
    }

    private static GameService newService() {
        GameRulesEngine rules = new GameRulesEngine();
        return new GameService(new SessionStore(), rules, new AIOpponent(rules));
    }

    private static void testCreateGameDefaultsAndSymbolSwap() {
        GameService service = newService();

        GameSession defaults = service.createGame("PvP", "  ", null, "");
        check("Player 1".equals(defaults.getPlayerBySymbol(Symbol.X).getName()), "blank player 1 name should default");
        check("Player 2".equals(defaults.getPlayerBySymbol(Symbol.O).getName()), "blank player 2 name should default");
        check(defaults.getCurrentTurn() == Symbol.X, "X should move first");

        GameSession swapped = service.createGame("PvP", "Alice", "O", "Bob");
        check(swapped.getPlayerBySymbol(Symbol.X).getName().equals("Bob"), "player choosing O should occupy O slot");
        check(swapped.getPlayerBySymbol(Symbol.O).getName().equals("Alice"), "player choosing O should be Alice");
        check(!swapped.getPlayerBySymbol(Symbol.X).isComputer(), "PvP players must be human");
        check(swapped.getStatus() == GameStatus.IN_PROGRESS, "new game should be in progress");
        check(!swapped.hasAnyMove(), "new PvP game should have an empty board");

        GameSession alias = service.createGame("player_vs_ai", "Alice", "X", "ignored");
        check(alias.getMode() == GameMode.PVAI, "mode aliases should be accepted");
        check("Computer".equals(alias.getPlayerBySymbol(Symbol.O).getName()), "PvAI opponent should be named Computer");
        check(alias.getPlayerBySymbol(Symbol.O).isComputer(), "PvAI opponent should be flagged as computer");
    }

    private static void testCreateGameValidation() {
        GameService service = newService();
        expectError(() -> service.createGame("chess", "A", "X", "B"), ErrorCode.INVALID_MODE, "bad mode");
        expectError(() -> service.createGame(null, "A", "X", "B"), ErrorCode.INVALID_MODE, "missing mode");
        expectError(() -> service.createGame("PVP", "A", "Z", "B"), ErrorCode.INVALID_SYMBOL, "bad symbol");
        expectError(() -> service.createGame("PVP", "A!", "X", "B"), ErrorCode.INVALID_NAME, "bad character in name");
        expectError(() -> service.createGame("PVP", "ABCDEFGHIJKLMNOPQRSTU", "X", "B"), ErrorCode.INVALID_NAME,
            "name longer than 20 characters");
        expectError(() -> service.createGame("PVP", "Alice", "X", "alice"), ErrorCode.INVALID_NAME,
            "duplicate names (case-insensitive)");
        check(service.createGame("PVP", "Ali-ce_1", "X", "Bob 2").getPlayerBySymbol(Symbol.X).getName().equals("Ali-ce_1"),
            "allowed name characters should be accepted");
    }

    private static void testPvaiHumanMovesFirst() {
        GameService service = newService();
        GameSession session = service.createGame("PvAI", "Alice", "X", null);
        String id = session.getSessionId();
        check(!session.hasAnyMove(), "AI should not move first when human is X");

        session = service.submitMove(id, "X", 0, 0);
        check(session.getBoard().get(0, 0) == Symbol.X, "human X move should be placed");
        check(session.getBoard().get(1, 1) == Symbol.O, "AI O should reply in the center");
        check(session.getCurrentTurn() == Symbol.X, "turn should return to the human");
        check(session.getStatus() == GameStatus.IN_PROGRESS, "game should still be in progress");
        check(session.getPlayerBySymbol(Symbol.O).isComputer(), "O should be the computer");
    }

    private static void testPvaiAiOpensWhenHumanIsO() {
        GameService service = newService();
        GameSession session = service.createGame("PVAI", "Alice", "O", null);
        check(session.getBoard().get(0, 0) == Symbol.X, "AI X should open at (0,0)");
        check(session.getCurrentTurn() == Symbol.O, "turn should belong to the human O");
        check(session.getStatus() == GameStatus.IN_PROGRESS, "game should be in progress after AI opener");

        session = service.submitMove(session.getSessionId(), "O", 0, 1);
        check(session.getBoard().get(0, 1) == Symbol.O, "human O move should be placed");
        check(session.getPlayerBySymbol(Symbol.X).isComputer(), "X should be the computer");
        check(session.getCurrentTurn() == Symbol.O, "turn should return to the human");
        final String id = session.getSessionId();
        expectError(() -> service.submitMove(id, "X", 2, 2), ErrorCode.NOT_YOUR_TURN,
            "human should not submit moves for the AI");
    }

    private static void testPvaiIgnoresPlayer2Name() {
        GameService service = newService();
        GameSession created = service.createGame("PVAI", "Alice", "X", "Bad Name!");
        check("Alice".equals(created.getPlayerBySymbol(Symbol.X).getName()), "human name should be kept");
        check("Computer".equals(created.getPlayerBySymbol(Symbol.O).getName()),
            "PvAI should ignore the Player 2 name on create");
        check(created.getPlayerBySymbol(Symbol.O).isComputer(), "O should be the computer");

        GameSession updated = service.configurePlayers(created.getSessionId(), "Bob", "O", "Bad Name!");
        check("Bob".equals(updated.getPlayerBySymbol(Symbol.O).getName()), "human O should be renamed");
        check("Computer".equals(updated.getPlayerBySymbol(Symbol.X).getName()),
            "PvAI should ignore the Player 2 name on configure");
        check(updated.getBoard().get(0, 0) == Symbol.X, "computer X should open automatically after configure");
        check(updated.getCurrentTurn() == Symbol.O, "turn should pass to human O after the AI opener");
    }

    private static void testConfigurePlayers() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();

        GameSession updated = service.configurePlayers(id, "Carol", "O", "Dave");
        check("Dave".equals(updated.getPlayerBySymbol(Symbol.X).getName()), "configure should swap the X player");
        check("Carol".equals(updated.getPlayerBySymbol(Symbol.O).getName()), "configure should place the O player");
        check(updated.getCurrentTurn() == Symbol.X, "turn should reset to X");
        check(!updated.hasAnyMove(), "board should stay empty");
        check(updated.getStatus() == GameStatus.IN_PROGRESS, "status should remain in progress");

        expectError(() -> service.configurePlayers("missing", "A", "X", "B"), ErrorCode.GAME_NOT_FOUND,
            "configure on unknown session");
        expectError(() -> service.configurePlayers(id, "A!", "X", "B"), ErrorCode.INVALID_NAME,
            "configure with invalid name");
    }

    private static void testConfigurePlayersRejectsAfterMove() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        service.submitMove(session.getSessionId(), "X", 0, 0);
        expectError(() -> service.configurePlayers(session.getSessionId(), "Carol", "X", "Dave"),
            ErrorCode.GAME_ALREADY_STARTED, "configure after a move");

        GameSession pvai = service.createGame("PVAI", "Alice", "O", null);
        expectError(() -> service.configurePlayers(pvai.getSessionId(), "Alice", "O", null),
            ErrorCode.GAME_ALREADY_STARTED, "configure after AI opening move");
    }

    private static void testSubmitMoveValidation() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();

        expectError(() -> service.submitMove(id, null, 0, 0), ErrorCode.MALFORMED_REQUEST, "missing symbol");
        expectError(() -> service.submitMove(id, "X", null, 0), ErrorCode.MALFORMED_REQUEST, "missing row");
        expectError(() -> service.submitMove(id, "X", 0, null), ErrorCode.MALFORMED_REQUEST, "missing col");
        expectError(() -> service.submitMove(id, "Z", 0, 0), ErrorCode.INVALID_SYMBOL, "bad symbol");
        expectError(() -> service.submitMove(id, "O", 0, 0), ErrorCode.NOT_YOUR_TURN, "O moving first");
        expectError(() -> service.submitMove(id, "X", -1, 0), ErrorCode.CELL_OUT_OF_RANGE, "negative row");
        expectError(() -> service.submitMove(id, "X", 3, 0), ErrorCode.CELL_OUT_OF_RANGE, "row above 2");
        expectError(() -> service.submitMove("missing", "X", 0, 0), ErrorCode.GAME_NOT_FOUND, "unknown session");

        service.submitMove(id, "X", 0, 0);
        expectError(() -> service.submitMove(id, "O", 0, 0), ErrorCode.CELL_OCCUPIED, "occupied cell");
        service.submitMove(id, "O", 1, 0);
        service.submitMove(id, "X", 0, 1);
        service.submitMove(id, "O", 1, 1);
        GameSession finished = service.submitMove(id, "X", 0, 2);
        check(finished.getStatus() == GameStatus.X_WON, "X should win on the top row");
        check(finished.getWinningLine() != null && finished.getWinningLine().length == 3, "winning line should be set");
        expectError(() -> service.submitMove(id, "O", 2, 2), ErrorCode.GAME_ALREADY_FINISHED, "move after win");
    }

    private static void testScoreboardAcrossRestartAndDraw() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();

        // X wins
        service.submitMove(id, "X", 0, 0);
        service.submitMove(id, "O", 1, 0);
        service.submitMove(id, "X", 0, 1);
        service.submitMove(id, "O", 1, 1);
        session = service.submitMove(id, "X", 0, 2);
        check(session.getScoreboard().getXWins() == 1, "X win should be recorded once");
        check(session.getScoreboard().getFinishedGames() == 1, "finished games should be 1 after first win");

        // Restart and play a draw (X O X / X O O / O X X)
        service.restart(id);
        service.submitMove(id, "X", 0, 0);
        service.submitMove(id, "O", 0, 1);
        service.submitMove(id, "X", 0, 2);
        service.submitMove(id, "O", 1, 1);
        service.submitMove(id, "X", 1, 0);
        service.submitMove(id, "O", 1, 2);
        service.submitMove(id, "X", 2, 1);
        service.submitMove(id, "O", 2, 0);
        session = service.submitMove(id, "X", 2, 2);
        check(session.getStatus() == GameStatus.DRAW, "board should end in a draw");
        check(session.getWinner() == null, "draw should have no winner");
        check(session.getWinningLine() == null, "draw should have no winning line");
        check(session.getScoreboard().getDraws() == 1, "draw should be recorded");
        check(session.getScoreboard().getXWins() == 1, "X wins should be preserved");
        check(session.getScoreboard().getFinishedGames() == 2, "finished games should be 2");

        // Restart and let O win
        service.restart(id);
        service.submitMove(id, "X", 0, 0);
        service.submitMove(id, "O", 1, 0);
        service.submitMove(id, "X", 2, 2);
        service.submitMove(id, "O", 1, 1);
        service.submitMove(id, "X", 0, 1);
        session = service.submitMove(id, "O", 1, 2);
        check(session.getStatus() == GameStatus.O_WON, "O should win on the middle row");
        check(session.getScoreboard().getOWins() == 1, "O win should be recorded");
        check(session.getScoreboard().getXWins() == 1, "X wins should remain 1");
        check(session.getScoreboard().getDraws() == 1, "draws should remain 1");
        check(session.getScoreboard().getFinishedGames() == 3, "finished games should be 3");

        service.restart(id);
        session = service.restart(id);
        check(session.getScoreboard().getFinishedGames() == 3, "restarting again must not change the scoreboard");
    }

    private static void testRestartResetsBoardAndKeepsScoreboard() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();
        service.submitMove(id, "X", 0, 0);
        service.submitMove(id, "O", 1, 1);
        service.submitMove(id, "X", 0, 1);
        service.submitMove(id, "O", 1, 0);
        session = service.submitMove(id, "X", 0, 2);
        check(session.getStatus() == GameStatus.X_WON, "X should win before restart");

        session = service.restart(id);
        check(session.getStatus() == GameStatus.IN_PROGRESS, "restart should set status to in progress");
        check(session.getCurrentTurn() == Symbol.X, "restart should reset turn to X");
        check(session.getWinner() == null, "restart should clear winner");
        check(session.getWinningLine() == null, "restart should clear winning line");
        check(!session.hasAnyMove(), "restart should clear the board");
        check(session.getScoreboard().getXWins() == 1, "restart should keep scoreboard");
        check("Alice".equals(session.getPlayerBySymbol(Symbol.X).getName()), "restart should keep players");
        check(session.getSessionId().equals(id), "restart should keep session id");
        check(session.getMode() == GameMode.PVP, "restart should keep mode");

        // Configure players after restart (board is empty) should keep scoreboard too.
        session = service.configurePlayers(id, "Carol", "X", "Dave");
        check(session.getScoreboard().getXWins() == 1, "configurePlayers should keep scoreboard");
        check("Carol".equals(session.getPlayerBySymbol(Symbol.X).getName()), "configurePlayers should update names");

        // Restart with AI as X should replay the AI opening move.
        GameSession pvai = service.createGame("PVAI", "Alice", "O", null);
        service.submitMove(pvai.getSessionId(), "O", 2, 2);
        GameSession restartedPvai = service.restart(pvai.getSessionId());
        check(restartedPvai.getBoard().get(0, 0) == Symbol.X, "restart with AI as X should replay opening move");
        check(restartedPvai.getCurrentTurn() == Symbol.O, "turn should be O after AI opening move");
    }

    private static void testGetStateMissingSession() {
        GameService service = newService();
        expectError(() -> service.getState("nope"), ErrorCode.GAME_NOT_FOUND, "getState unknown session");
        expectError(() -> service.getState("  "), ErrorCode.GAME_NOT_FOUND, "getState blank session");
        expectError(() -> service.getState(null), ErrorCode.GAME_NOT_FOUND, "getState null session");
        GameSession session = service.createGame("PVP", "Alice", "X", "Bob");
        check(service.getState(session.getSessionId()) == session, "getState should return the stored session");
    }

    private static void expectError(Runnable action, ErrorCode expected, String label) {
        try {
            action.run();
            throw new AssertionError("Expected " + expected + " for " + label);
        } catch (GameException e) {
            check(e.getCode() == expected, label + " should throw " + expected + " but was " + e.getCode());
        }
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("FAILED: " + message);
        }
    }
}
