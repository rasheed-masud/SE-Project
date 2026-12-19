package tictactoe.model;

public enum GameMode {
    PVP,
    PVAI;

    public static GameMode fromString(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Game mode is required.");
        }
        String v = value.trim().toUpperCase();
        if ("PVP".equals(v) || "PLAYER_VS_PLAYER".equals(v)) {
            return PVP;
        }
        if ("PVAI".equals(v) || "PLAYER_VS_AI".equals(v)) {
            return PVAI;
        }
        throw new IllegalArgumentException("Unsupported game mode. Allowed values: PvP, PvAI.");
    }
}
