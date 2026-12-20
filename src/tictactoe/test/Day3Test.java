package tictactoe.test;

import tictactoe.ai.AIOpponent;
import tictactoe.api.GameService;
import tictactoe.engine.GameRulesEngine;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.GameSession;
import tictactoe.model.GameStatus;
import tictactoe.model.Symbol;
import tictactoe.store.SessionStore;

public class Day3Test {
    public static void main(String[] args) {
        testSubmitMove();
        testInvalidMoves();
        testWinBySubmitMove();
        System.out.println("All Day 3 tests passed!");
    }

    private static GameService newService() {
        GameRulesEngine rules = new GameRulesEngine();
        return new GameService(new SessionStore(), rules, new AIOpponent(rules));
    }

    private static void testSubmitMove() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();

        session = service.submitMove(id, "X", 0, 0);
        check(session.getBoard().get(0, 0) == Symbol.X, "X should be placed");
        check(session.getCurrentTurn() == Symbol.O, "turn should change to O");

        session = service.submitMove(id, "O", 1, 1);
        check(session.getBoard().get(1, 1) == Symbol.O, "O should be placed");
        check(session.getCurrentTurn() == Symbol.X, "turn should change to X");
    }

    private static void testInvalidMoves() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();
        service.submitMove(id, "X", 0, 0);

        expectError(() -> service.submitMove(id, "X", 1, 1), ErrorCode.NOT_YOUR_TURN, "wrong turn");
        expectError(() -> service.submitMove(id, "O", 0, 0), ErrorCode.CELL_OCCUPIED, "occupied cell");
        expectError(() -> service.submitMove("missing", "X", 0, 0), ErrorCode.GAME_NOT_FOUND, "missing session");
    }

    private static void testWinBySubmitMove() {
        GameService service = newService();
        GameSession session = service.createGame("PvP", "Alice", "X", "Bob");
        String id = session.getSessionId();

        service.submitMove(id, "X", 0, 0);
        service.submitMove(id, "O", 1, 0);
        service.submitMove(id, "X", 0, 1);
        service.submitMove(id, "O", 1, 1);
        session = service.submitMove(id, "X", 0, 2);

        check(session.getStatus() == GameStatus.X_WON, "X should win");
        check(session.getWinner() == Symbol.X, "winner should be X");
        check(session.getScoreboard().getXWins() == 1, "win should be recorded once");
        expectError(() -> service.submitMove(id, "O", 2, 2), ErrorCode.GAME_ALREADY_FINISHED, "move after finish");
    }

    private static void expectError(Runnable action, ErrorCode expected, String label) {
        try {
            action.run();
            throw new AssertionError("Expected " + expected + " for " + label);
        } catch (GameException e) {
            check(e.getCode() == expected, label + " should throw " + expected);
        }
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("FAILED: " + message);
        }
    }
}
