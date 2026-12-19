package tictactoe.test;

import tictactoe.engine.GameRulesEngine;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.Board;
import tictactoe.model.GameMode;
import tictactoe.model.GameSession;
import tictactoe.model.GameStatus;
import tictactoe.model.Move;
import tictactoe.model.Symbol;
import tictactoe.store.SessionStore;

public class Day2Test {
    public static void main(String[] args) {
        testSessionStore();
        testMoveValidation();
        testWinAndDraw();
        System.out.println("All Day 2 tests passed!");
    }

    private static void testSessionStore() {
        SessionStore store = new SessionStore();
        GameSession session = new GameSession("s1", GameMode.PVP);

        store.save(session);
        check(store.size() == 1, "store should have 1 session");
        check(store.load("s1") == session, "should load saved session");

        store.delete("s1");
        check(store.size() == 0, "store should be empty after delete");
        check(store.load("s1") == null, "deleted session should be null");
    }

    private static void testMoveValidation() {
        GameRulesEngine rules = new GameRulesEngine();
        Board board = new Board();

        // Valid move
        rules.validateMove(board, GameStatus.IN_PROGRESS, Symbol.X, new Move(Symbol.X, 0, 0));
        board.set(0, 0, Symbol.X);

        // Occupied cell
        expectError(() -> rules.validateMove(board, GameStatus.IN_PROGRESS, Symbol.O, new Move(Symbol.O, 0, 0)),
                ErrorCode.CELL_OCCUPIED, "occupied cell");

        // Wrong turn
        expectError(() -> rules.validateMove(board, GameStatus.IN_PROGRESS, Symbol.O, new Move(Symbol.X, 1, 1)),
                ErrorCode.NOT_YOUR_TURN, "wrong turn");

        // Out of range
        expectError(() -> rules.validateMove(board, GameStatus.IN_PROGRESS, Symbol.O, new Move(Symbol.O, 3, 0)),
                ErrorCode.CELL_OUT_OF_RANGE, "out of range");
    }

    private static void testWinAndDraw() {
        GameRulesEngine rules = new GameRulesEngine();

        // X wins top row
        Board winBoard = new Board();
        winBoard.set(0, 0, Symbol.X);
        winBoard.set(0, 1, Symbol.X);
        winBoard.set(0, 2, Symbol.X);
        winBoard.set(1, 0, Symbol.O);
        winBoard.set(1, 1, Symbol.O);
        GameRulesEngine.Evaluation winEval = rules.evaluateBoard(winBoard);
        check(winEval.getStatus() == GameStatus.X_WON, "status should be X_WON");
        check(winEval.getWinner() == Symbol.X, "winner should be X");

        // Draw board
        Board drawBoard = new Board();
        drawBoard.set(0, 0, Symbol.X);
        drawBoard.set(0, 1, Symbol.O);
        drawBoard.set(0, 2, Symbol.X);
        drawBoard.set(1, 0, Symbol.X);
        drawBoard.set(1, 1, Symbol.O);
        drawBoard.set(1, 2, Symbol.O);
        drawBoard.set(2, 0, Symbol.O);
        drawBoard.set(2, 1, Symbol.X);
        drawBoard.set(2, 2, Symbol.X);
        GameRulesEngine.Evaluation drawEval = rules.evaluateBoard(drawBoard);
        check(drawEval.getStatus() == GameStatus.DRAW, "status should be DRAW");
        check(drawEval.getWinner() == null, "draw should have no winner");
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
