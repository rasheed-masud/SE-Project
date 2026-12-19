package tictactoe.model;

import java.time.Instant;

public class GameSession {
    private final String sessionId;
    private final GameMode mode;
    private Player playerX;
    private Player playerO;
    private Board board;
    private GameStatus status;
    private Symbol currentTurn;
    private Symbol winner;
    private int[][] winningLine;
    private final Scoreboard scoreboard;
    private boolean resultRecorded;
    private Instant lastActivity;

    public GameSession(String sessionId, GameMode mode) {
        this.sessionId = sessionId;
        this.mode = mode;
        this.board = new Board();
        this.status = GameStatus.IN_PROGRESS;
        this.currentTurn = Symbol.X;
        this.scoreboard = new Scoreboard();
        this.lastActivity = Instant.now();
    }

    public String getSessionId() {
        return sessionId;
    }

    public GameMode getMode() {
        return mode;
    }

    public Player getPlayerX() {
        return playerX;
    }

    public void setPlayerX(Player playerX) {
        this.playerX = playerX;
    }

    public Player getPlayerO() {
        return playerO;
    }

    public void setPlayerO(Player playerO) {
        this.playerO = playerO;
    }

    public Board getBoard() {
        return board;
    }

    public void setBoard(Board board) {
        this.board = board;
    }

    public GameStatus getStatus() {
        return status;
    }

    public void setStatus(GameStatus status) {
        this.status = status;
    }

    public Symbol getCurrentTurn() {
        return currentTurn;
    }

    public void setCurrentTurn(Symbol currentTurn) {
        this.currentTurn = currentTurn;
    }

    public Symbol getWinner() {
        return winner;
    }

    public void setWinner(Symbol winner) {
        this.winner = winner;
    }

    public int[][] getWinningLine() {
        return winningLine;
    }

    public void setWinningLine(int[][] winningLine) {
        this.winningLine = winningLine;
    }

    public Scoreboard getScoreboard() {
        return scoreboard;
    }

    public boolean isResultRecorded() {
        return resultRecorded;
    }

    public void setResultRecorded(boolean resultRecorded) {
        this.resultRecorded = resultRecorded;
    }

    public Instant getLastActivity() {
        return lastActivity;
    }

    public void touch() {
        this.lastActivity = Instant.now();
    }

    public Player getPlayerBySymbol(Symbol symbol) {
        if (symbol == Symbol.X) {
            return playerX;
        }
        return playerO;
    }

    public boolean hasAnyMove() {
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                if (!board.isEmpty(r, c)) {
                    return true;
                }
            }
        }
        return false;
    }
}
