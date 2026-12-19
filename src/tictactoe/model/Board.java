package tictactoe.model;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Board {
    private final Symbol[][] cells;

    public Board() {
        this.cells = new Symbol[3][3];
    }

    private Board(Symbol[][] cells) {
        this.cells = cells;
    }

    public Symbol get(int row, int col) {
        return cells[row][col];
    }

    public void set(int row, int col, Symbol symbol) {
        cells[row][col] = symbol;
    }

    public boolean isEmpty(int row, int col) {
        return cells[row][col] == null;
    }

    public List<int[]> emptyCells() {
        List<int[]> result = new ArrayList<int[]>();
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                if (cells[r][c] == null) {
                    result.add(new int[] { r, c });
                }
            }
        }
        return result;
    }

    public boolean isFull() {
        return emptyCells().isEmpty();
    }

    public Board copy() {
        Symbol[][] copy = new Symbol[3][3];
        for (int r = 0; r < 3; r++) {
            copy[r] = Arrays.copyOf(cells[r], 3);
        }
        return new Board(copy);
    }

    public String[][] toStringGrid() {
        String[][] grid = new String[3][3];
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                grid[r][c] = cells[r][c] == null ? "" : cells[r][c].name();
            }
        }
        return grid;
    }
}
