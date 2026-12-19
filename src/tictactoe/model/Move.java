package tictactoe.model;

public class Move {
    private final Symbol symbol;
    private final int row;
    private final int col;

    public Move(Symbol symbol, int row, int col) {
        this.symbol = symbol;
        this.row = row;
        this.col = col;
    }

    public Symbol getSymbol() {
        return symbol;
    }

    public int getRow() {
        return row;
    }

    public int getCol() {
        return col;
    }
}
