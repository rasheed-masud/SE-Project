package tictactoe.error;

public enum ErrorCode {
    MALFORMED_REQUEST(400, "The request could not be understood. Please check the request format."),
    INVALID_MODE(400, "Unsupported game mode. Allowed values: PvP, PvAI."),
    INVALID_SYMBOL(400, "Players must use different symbols (X and O)."),
    INVALID_NAME(400, "Player names must be 1-20 characters (letters, digits, spaces, hyphens, underscores) and different from each other."),
    CELL_OUT_OF_RANGE(400, "Row and column must be whole numbers from 0 to 2."),
    GAME_NOT_FOUND(404, "Game session not found. Please start a new game."),
    UNSUPPORTED_OPERATION(404, "The requested operation is not supported."),
    NOT_YOUR_TURN(409, "It is not your turn."),
    CELL_OCCUPIED(409, "That cell is already taken. Please choose an empty cell."),
    GAME_ALREADY_FINISHED(409, "The game is already over. Restart the game to play again."),
    GAME_ALREADY_STARTED(409, "Players cannot be changed once the game has started."),
    INVALID_BOARD_STATE(500, "The board is in an illegal state. The request was not processed."),
    INTERNAL_ERROR(500, "An unexpected error occurred. Please try again.");

    private final int status;
    private final String message;

    ErrorCode(int status, String message) {
        this.status = status;
        this.message = message;
    }

    public int getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }
}
