package tictactoe.model;

public class Scoreboard {
    private int xWins;
    private int oWins;
    private int draws;
    private int finishedGames;

    public int getXWins() {
        return xWins;
    }

    public int getOWins() {
        return oWins;
    }

    public int getDraws() {
        return draws;
    }

    public int getFinishedGames() {
        return finishedGames;
    }

    public void recordWin(Symbol symbol) {
        if (symbol == Symbol.X) {
            xWins++;
        } else {
            oWins++;
        }
        finishedGames++;
    }

    public void recordDraw() {
        draws++;
        finishedGames++;
    }
}
