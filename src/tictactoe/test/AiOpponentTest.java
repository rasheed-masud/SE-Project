package tictactoe.test;

import tictactoe.ai.AIOpponent;
import tictactoe.engine.GameRulesEngine;
import tictactoe.model.Board;
import tictactoe.model.GameStatus;
import tictactoe.model.Symbol;

public class AiOpponentTest {
    private static final GameRulesEngine rules = new GameRulesEngine();
    private static final AIOpponent ai = new AIOpponent(rules);

    public static void main(String[] args) {
        testTakesImmediateWin();
        testBlocksImmediateThreat();
        testNeverLosesAsX();
        testNeverLosesAsO();
        System.out.println("All AI tests passed!");
    }

    private static void testTakesImmediateWin() {
        Board board = new Board();
        board.set(0, 0, Symbol.X);
        board.set(0, 1, Symbol.X);
        board.set(1, 0, Symbol.O);
        board.set(1, 1, Symbol.O);
        int[] move = ai.chooseMove(board, Symbol.X);
        check(move != null && move[0] == 0 && move[1] == 2, "AI should complete the top row to win");
    }

    private static void testBlocksImmediateThreat() {
        Board board = new Board();
        board.set(0, 0, Symbol.O);
        board.set(0, 1, Symbol.O);
        board.set(1, 1, Symbol.X);
        board.set(2, 2, Symbol.X);
        int[] move = ai.chooseMove(board, Symbol.X);
        check(move != null && move[0] == 0 && move[1] == 2, "AI should block the opponent's top-row threat");
    }

    private static void testNeverLosesAsX() {
        int[] leaves = new int[] { 0 };
        explore(new Board(), Symbol.X, Symbol.X, leaves);
        check(leaves[0] > 0, "exhaustive search should visit terminal positions");
    }

    private static void testNeverLosesAsO() {
        int[] leaves = new int[] { 0 };
        explore(new Board(), Symbol.O, Symbol.X, leaves);
        check(leaves[0] > 0, "exhaustive search should visit terminal positions");
    }

    /**
     * Plays every possible human line against the AI. Fails if the AI ever loses.
     */
    private static void explore(Board board, Symbol aiSymbol, Symbol turn, int[] leaves) {
        GameStatus status = rules.evaluateBoard(board).getStatus();
        if (status.isFinished()) {
            leaves[0]++;
            Symbol opponent = aiSymbol.other();
            boolean aiLost = (opponent == Symbol.X && status == GameStatus.X_WON)
                || (opponent == Symbol.O && status == GameStatus.O_WON);
            check(!aiLost, "AI lost as " + aiSymbol + " on board:\n" + render(board));
            return;
        }

        if (turn == aiSymbol) {
            int[] move = ai.chooseMove(board, aiSymbol);
            check(move != null, "AI must return a move while game is in progress");
            check(move[0] >= 0 && move[0] <= 2 && move[1] >= 0 && move[1] <= 2,
                "AI move must be in range");
            check(board.isEmpty(move[0], move[1]), "AI must choose an empty cell");
            Board next = board.copy();
            next.set(move[0], move[1], aiSymbol);
            explore(next, aiSymbol, turn.other(), leaves);
            return;
        }

        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                if (board.isEmpty(r, c)) {
                    Board next = board.copy();
                    next.set(r, c, turn);
                    explore(next, aiSymbol, turn.other(), leaves);
                }
            }
        }
    }

    private static String render(Board board) {
        StringBuilder sb = new StringBuilder();
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                Symbol s = board.get(r, c);
                sb.append(s == null ? "." : s.name());
            }
            sb.append('\n');
        }
        return sb.toString();
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("FAILED: " + message);
        }
    }
}
