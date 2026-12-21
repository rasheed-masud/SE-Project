package tictactoe.ai;

import java.util.List;
import tictactoe.engine.GameRulesEngine;
import tictactoe.model.Board;
import tictactoe.model.GameStatus;
import tictactoe.model.Symbol;

public class AIOpponent {
    private final GameRulesEngine rules;

    public AIOpponent(GameRulesEngine rules) {
        this.rules = rules;
    }

    public int[] chooseMove(Board board, Symbol aiSymbol) {
        List<int[]> empties = board.emptyCells();
        if (empties.isEmpty()) {
            return null;
        }

        // (b) win if possible
        for (int[] cell : empties) {
            Board copy = board.copy();
            copy.set(cell[0], cell[1], aiSymbol);
            GameRulesEngine.Evaluation eval = rules.evaluateBoard(copy);
            if (isWin(eval.getStatus(), aiSymbol)) {
                return cell;
            }
        }

        // (c) block opponent immediate win
        Symbol opponent = aiSymbol.other();
        for (int[] cell : empties) {
            Board copy = board.copy();
            copy.set(cell[0], cell[1], opponent);
            if (hasThreeInARow(copy, opponent)) {
                return cell;
            }
        }

        // (d) minimax for best guaranteed result
        int bestScore = Integer.MIN_VALUE;
        int[] bestMove = empties.get(0);
        for (int[] cell : empties) {
            Board copy = board.copy();
            copy.set(cell[0], cell[1], aiSymbol);
            int score = minimax(copy, false, aiSymbol, opponent, 1);
            if (score > bestScore) {
                bestScore = score;
                bestMove = cell;
            }
        }
        return bestMove;
    }

    private int minimax(Board board, boolean maximizing, Symbol aiSymbol, Symbol opponent, int depth) {
        GameRulesEngine.Evaluation eval = rules.evaluateBoard(board);
        if (eval.getStatus() == GameStatus.DRAW) {
            return 0;
        }
        if (isWin(eval.getStatus(), aiSymbol)) {
            return 10 - depth;
        }
        if (isWin(eval.getStatus(), opponent)) {
            return depth - 10;
        }

        List<int[]> empties = board.emptyCells();
        if (maximizing) {
            int best = Integer.MIN_VALUE;
            for (int[] cell : empties) {
                Board copy = board.copy();
                copy.set(cell[0], cell[1], aiSymbol);
                int score = minimax(copy, false, aiSymbol, opponent, depth + 1);
                if (score > best) {
                    best = score;
                }
            }
            return best;
        } else {
            int best = Integer.MAX_VALUE;
            for (int[] cell : empties) {
                Board copy = board.copy();
                copy.set(cell[0], cell[1], opponent);
                int score = minimax(copy, true, aiSymbol, opponent, depth + 1);
                if (score < best) {
                    best = score;
                }
            }
            return best;
        }
    }

    private boolean hasThreeInARow(Board board, Symbol symbol) {
        for (int[][] line : rules.getWinningLines()) {
            if (board.get(line[0][0], line[0][1]) == symbol
                && board.get(line[1][0], line[1][1]) == symbol
                && board.get(line[2][0], line[2][1]) == symbol) {
                return true;
            }
        }
        return false;
    }

    private boolean isWin(GameStatus status, Symbol symbol) {
        return (symbol == Symbol.X && status == GameStatus.X_WON)
            || (symbol == Symbol.O && status == GameStatus.O_WON);
    }
}
