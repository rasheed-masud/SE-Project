package tictactoe.api;

import java.security.SecureRandom;
import java.util.Base64;
import tictactoe.ai.AIOpponent;
import tictactoe.engine.GameRulesEngine;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.Board;
import tictactoe.model.GameMode;
import tictactoe.model.GameSession;
import tictactoe.model.GameStatus;
import tictactoe.model.Move;
import tictactoe.model.Player;
import tictactoe.model.Symbol;
import tictactoe.store.SessionStore;

public class GameService {
    private final SessionStore store;
    private final GameRulesEngine rules;
    private final AIOpponent ai;
    private final SecureRandom random;

    public GameService(SessionStore store, GameRulesEngine rules, AIOpponent ai) {
        this.store = store;
        this.rules = rules;
        this.ai = ai;
        this.random = new SecureRandom();
    }

    public synchronized GameSession createGame(String modeValue, String p1Name, String p1Symbol, String p2Name) {
        GameMode mode;
        try {
            mode = GameMode.fromString(modeValue);
        } catch (IllegalArgumentException e) {
            throw new GameException(ErrorCode.INVALID_MODE);
        }
        String id = newSessionId();
        GameSession session = new GameSession(id, mode);
        configureNewSession(session, p1Name, p1Symbol, p2Name);
        // If AI is X (plays first) in PVAI
        maybePlayAiFirst(session);
        store.save(session);
        return session;
    }

    public synchronized GameSession configurePlayers(String sessionId, String p1Name, String p1Symbol, String p2Name) {
        GameSession session = getExisting(sessionId);
        if (session.hasAnyMove()) {
            throw new GameException(ErrorCode.GAME_ALREADY_STARTED);
        }
        configureNewSession(session, p1Name, p1Symbol, p2Name);
        // Reset board/state for configured fresh game
        session.setBoard(new Board());
        session.setStatus(GameStatus.IN_PROGRESS);
        session.setCurrentTurn(Symbol.X);
        session.setWinner(null);
        session.setWinningLine(null);
        session.setResultRecorded(false);
        maybePlayAiFirst(session);
        store.save(session);
        return session;
    }

    public synchronized GameSession submitMove(String sessionId, String symbolValue, Integer row, Integer col) {
        GameSession session = getExisting(sessionId);
        if (symbolValue == null || row == null || col == null) {
            throw new GameException(ErrorCode.MALFORMED_REQUEST);
        }
        Symbol symbol;
        try {
            symbol = Symbol.fromString(symbolValue);
        } catch (IllegalArgumentException e) {
            throw new GameException(ErrorCode.INVALID_SYMBOL);
        }
        Move move = new Move(symbol, row, col);
        applyMove(session, move);

        // REQ-GAME-3.1b: AI reply move if needed
        if (session.getMode() == GameMode.PVAI && session.getStatus() == GameStatus.IN_PROGRESS) {
            Player current = session.getPlayerBySymbol(session.getCurrentTurn());
            if (current != null && current.isComputer()) {
                playAiMove(session);
            }
        }

        store.save(session);
        return session;
    }

    public synchronized GameSession getState(String sessionId) {
        GameSession session = getExisting(sessionId);
        store.save(session); // touch
        return session;
    }

    public synchronized GameSession restart(String sessionId) {
        GameSession session = getExisting(sessionId);
        session.setBoard(new Board());
        session.setStatus(GameStatus.IN_PROGRESS);
        session.setCurrentTurn(Symbol.X);
        session.setWinner(null);
        session.setWinningLine(null);
        session.setResultRecorded(false);
        // PvAI where AI is X -> AI plays first
        maybePlayAiFirst(session);
        store.save(session);
        return session;
    }

    private void configureNewSession(GameSession session, String p1Name, String p1SymbolValue, String p2Name) {
        String name1 = normalizeName(p1Name, "Player 1");
        String name2 = normalizeName(p2Name, session.getMode() == GameMode.PVAI ? "Computer" : "Player 2");

        Symbol symbol1 = Symbol.X;
        if (p1SymbolValue != null && !p1SymbolValue.trim().isEmpty()) {
            try {
                symbol1 = Symbol.fromString(p1SymbolValue);
            } catch (IllegalArgumentException e) {
                throw new GameException(ErrorCode.INVALID_SYMBOL);
            }
        }

        validateName(name1);
        validateName(name2);
        if (name1.trim().equalsIgnoreCase(name2.trim())) {
            throw new GameException(ErrorCode.INVALID_NAME);
        }

        Symbol symbol2 = symbol1.other();
        if (session.getMode() == GameMode.PVAI) {
            // Human is player 1, AI gets remaining symbol and name Computer (unless custom not needed)
            name2 = "Computer";
            Player human = new Player(name1.trim(), symbol1, false);
            Player computer = new Player(name2, symbol2, true);
            if (symbol1 == Symbol.X) {
                session.setPlayerX(human);
                session.setPlayerO(computer);
            } else {
                session.setPlayerX(computer);
                session.setPlayerO(human);
            }
        } else {
            Player p1 = new Player(name1.trim(), symbol1, false);
            Player p2 = new Player(name2.trim(), symbol2, false);
            if (symbol1 == Symbol.X) {
                session.setPlayerX(p1);
                session.setPlayerO(p2);
            } else {
                session.setPlayerX(p2);
                session.setPlayerO(p1);
            }
        }
    }

    private void maybePlayAiFirst(GameSession session) {
        if (session.getMode() == GameMode.PVAI && session.getStatus() == GameStatus.IN_PROGRESS) {
            Player current = session.getPlayerBySymbol(session.getCurrentTurn());
            if (current != null && current.isComputer()) {
                playAiMove(session);
            }
        }
    }

    private void playAiMove(GameSession session) {
        Symbol aiSymbol = session.getCurrentTurn();
        int[] chosen = ai.chooseMove(session.getBoard().copy(), aiSymbol);
        if (chosen == null) {
            return;
        }
        Move move = new Move(aiSymbol, chosen[0], chosen[1]);
        try {
            applyMove(session, move);
        } catch (GameException e) {
            // REQ-GAME-6.1/EXCEPTION 1: fallback to first empty cell
            int[] fallback = firstEmpty(session.getBoard());
            if (fallback == null) {
                return;
            }
            applyMove(session, new Move(aiSymbol, fallback[0], fallback[1]));
        }
    }

    private void applyMove(GameSession session, Move move) {
        rules.validateMove(session.getBoard(), session.getStatus(), session.getCurrentTurn(), move);
        session.getBoard().set(move.getRow(), move.getCol(), move.getSymbol());
        GameRulesEngine.Evaluation eval = rules.evaluateBoard(session.getBoard());
        session.setStatus(eval.getStatus());
        session.setWinner(eval.getWinner());
        session.setWinningLine(eval.getWinningLine());

        if (session.getStatus().isFinished()) {
            recordResultOnce(session);
            // turn does not change on finish
        } else {
            session.setCurrentTurn(session.getCurrentTurn().other());
        }
    }

    private void recordResultOnce(GameSession session) {
        if (session.isResultRecorded()) {
            return;
        }
        if (session.getStatus() == GameStatus.DRAW) {
            session.getScoreboard().recordDraw();
        } else if (session.getStatus() == GameStatus.X_WON) {
            session.getScoreboard().recordWin(Symbol.X);
        } else if (session.getStatus() == GameStatus.O_WON) {
            session.getScoreboard().recordWin(Symbol.O);
        } else {
            return;
        }
        session.setResultRecorded(true);
    }

    private GameSession getExisting(String sessionId) {
        if (sessionId == null || sessionId.trim().isEmpty()) {
            throw new GameException(ErrorCode.GAME_NOT_FOUND);
        }
        GameSession session = store.load(sessionId.trim());
        if (session == null) {
            throw new GameException(ErrorCode.GAME_NOT_FOUND);
        }
        return session;
    }

    private void validateName(String name) {
        if (name == null) {
            throw new GameException(ErrorCode.INVALID_NAME);
        }
        String n = name.trim();
        if (n.length() < 1 || n.length() > 20) {
            throw new GameException(ErrorCode.INVALID_NAME);
        }
        for (int i = 0; i < n.length(); i++) {
            char c = n.charAt(i);
            boolean ok = Character.isLetterOrDigit(c) || c == ' ' || c == '-' || c == '_';
            if (!ok) {
                throw new GameException(ErrorCode.INVALID_NAME);
            }
        }
    }

    private String normalizeName(String value, String defaultName) {
        if (value == null || value.trim().isEmpty()) {
            return defaultName;
        }
        return value.trim();
    }

    private int[] firstEmpty(Board board) {
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                if (board.isEmpty(r, c)) {
                    return new int[] { r, c };
                }
            }
        }
        return null;
    }

    private String newSessionId() {
        byte[] bytes = new byte[16]; // 128 bits randomness (>=122)
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
