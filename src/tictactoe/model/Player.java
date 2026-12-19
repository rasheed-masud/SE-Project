package tictactoe.model;

public class Player {
    private final String name;
    private final Symbol symbol;
    private final boolean computer;

    public Player(String name, Symbol symbol, boolean computer) {
        this.name = name;
        this.symbol = symbol;
        this.computer = computer;
    }

    public String getName() {
        return name;
    }

    public Symbol getSymbol() {
        return symbol;
    }

    public boolean isComputer() {
        return computer;
    }
}
