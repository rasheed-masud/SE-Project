package tictactoe.engine;

import java.util.ArrayList;
import java.util.List;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.Board;
import tictactoe.model.GameStatus;
import tictactoe.model.Move;
import tictactoe.model.Symbol;

public class GameRulesEngine {
    private static final int[][][] WINNING_LINES = new int[][][] {
        { {0,0}, {0,1}, {0,2} },
        { {1,0}, {1,1}, {1,2} },
        { {2,0}, {2,1}, {2,2} },
        { {0,0}, {1,0}, {2,0} },
        { {0,1}, {1,1}, {2,1} },
        { {0,2}, {1,2}, {2,2} },
        { {0,0}, {1,1}, {2,2} },
        { {0,2}, {1,1}, {2,0} }
    };

    public static class Evaluation {
        private final GameStatus status;
        private final Symbol winner;
        private final int[][] winningLine;

        public Evaluation(GameStatus status, Symbol winner, int[][] winningLine) {
            this.status = status;
            this.winner = winner;
            this.winningLine = winningLine;
        }

        public GameStatus getStatus() {
            return status;
        }

        public Symbol getWinner() {
            return winner;
        }

        public int[][] getWinningLine() {
            return winningLine;
        }
    }

    public void validateMove(Board board, GameStatus status, Symbol currentTurn, Move move) {
        if (status == null || status.isFinished()) {
            throw new GameException(ErrorCode.GAME_ALREADY_FINISHED);
        }
        if (move == null || move.getSymbol() == null) {
            throw new GameException(ErrorCode.MALFORMED_REQUEST);
        }
        if (move.getSymbol() != currentTurn) {
            throw new GameException(ErrorCode.NOT_YOUR_TURN,
                "It is not your turn. Waiting for player " + currentTurn.name() + ".");
        }
        if (!isInRange(move.getRow()) || !isInRange(move.getCol())) {
            throw new GameException(ErrorCode.CELL_OUT_OF_RANGE);
        }
        if (!board.isEmpty(move.getRow(), move.getCol())) {
            throw new GameException(ErrorCode.CELL_OCCUPIED);
        }
    }

    public Evaluation evaluateBoard(Board board) {
        validateBoardState(board);
        for (int[][] line : WINNING_LINES) {
            Symbol a = board.get(line[0][0], line[0][1]);
            Symbol b = board.get(line[1][0], line[1][1]);
            Symbol c = board.get(line[2][0], line[2][1]);
            if (a != null && a == b && b == c) {
                GameStatus status = (a == Symbol.X) ? GameStatus.X_WON : GameStatus.O_WON;
                return new Evaluation(status, a, copyLine(line));
            }
        }
        if (board.isFull()) {
            return new Evaluation(GameStatus.DRAW, null, null);
        }
        return new Evaluation(GameStatus.IN_PROGRESS, null, null);
    }

    public List<int[]> emptyCells(Board board) {
        return board.emptyCells();
    }

    public int[][][] getWinningLines() {
        return WINNING_LINES;
    }

    private boolean isInRange(int value) {
        return value >= 0 && value <= 2;
    }

    private int[][] copyLine(int[][] line) {
        int[][] copy = new int[3][2];
        for (int i = 0; i < 3; i++) {
            copy[i][0] = line[i][0];
            copy[i][1] = line[i][1];
        }
        return copy;
    }

    private void validateBoardState(Board board) {
        int xCount = 0;
        int oCount = 0;
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                Symbol s = board.get(r, c);
                if (s == Symbol.X) {
                    xCount++;
                } else if (s == Symbol.O) {
                    oCount++;
                }
            }
        }
        if (oCount > xCount || xCount - oCount > 1) {
            throw new GameException(ErrorCode.INVALID_BOARD_STATE);
        }
        boolean xWin = hasWinningLine(board, Symbol.X);
        boolean oWin = hasWinningLine(board, Symbol.O);
        if (xWin && oWin) {
            throw new GameException(ErrorCode.INVALID_BOARD_STATE);
        }
        if (xWin && xCount != oCount + 1) {
            throw new GameException(ErrorCode.INVALID_BOARD_STATE);
        }
        if (oWin && xCount != oCount) {
            throw new GameException(ErrorCode.INVALID_BOARD_STATE);
        }
    }

    private boolean hasWinningLine(Board board, Symbol symbol) {
        for (int[][] line : WINNING_LINES) {
            if (board.get(line[0][0], line[0][1]) == symbol
                    && board.get(line[1][0], line[1][1]) == symbol
                    && board.get(line[2][0], line[2][1]) == symbol) {
                return true;
            }
        }
        return false;
    }
}
