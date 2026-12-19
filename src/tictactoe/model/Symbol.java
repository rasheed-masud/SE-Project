package tictactoe.model;

public enum Symbol {
    X,
    O;

    public Symbol other() {
        return this == X ? O : X;
    }

    public static Symbol fromString(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Symbol is required.");
        }
        String v = value.trim().toUpperCase();
        if ("X".equals(v)) {
            return X;
        }
        if ("O".equals(v)) {
            return O;
        }
        throw new IllegalArgumentException("Players must use different symbols (X and O).");
    }
}
