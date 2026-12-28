package tictactoe.test;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import tictactoe.ai.AIOpponent;
import tictactoe.api.GameHttpServer;
import tictactoe.api.GameService;
import tictactoe.engine.GameRulesEngine;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.GameSession;
import tictactoe.model.GameStatus;
import tictactoe.model.Symbol;
import tictactoe.store.SessionStore;

/**
 * Automated backend tests for Day 4-7 features: configurePlayers, restart,
 * PvAI (including AI-first as X), unbeatable AI, and GameHttpServer endpoints.
 */
public class Day7Test {
    public static void main(String[] args) throws Exception {
        testPvAiAiFirstAndRestart();
        testConfigurePlayersBeforeAndAfterMove();
        testAiNeverLosesAgainstFirstAvailable();
        testHttpServerRoundTrip();
        System.out.println("All Day 7 tests passed!");
    }

    private static GameService newService() {
        GameRulesEngine rules = new GameRulesEngine();
        return new GameService(new SessionStore(), rules, new AIOpponent(rules));
    }

    private static void testPvAiAiFirstAndRestart() {
        GameService service = newService();
        GameSession s = service.createGame("PVAI", "Ahmad", "O", "");
        assertTrue(s.getPlayerBySymbol(Symbol.X).isComputer(), "X should be Computer");
        assertTrue(s.hasAnyMove(), "AI should play opening move when X");
        assertTrue(s.getCurrentTurn() == Symbol.O, "Turn should pass to human O");

        GameSession restarted = service.restart(s.getSessionId());
        assertTrue(restarted.getStatus() == GameStatus.IN_PROGRESS, "Restarted game should be in progress");
        assertTrue(restarted.hasAnyMove(), "AI X should also play opening move after restart");
        assertTrue(restarted.getCurrentTurn() == Symbol.O, "Turn after AI opening move should be O");
    }

    private static void testConfigurePlayersBeforeAndAfterMove() {
        GameService service = newService();
        GameSession s = service.createGame("PVP", "Alice", "X", "Bob");
        GameSession updated = service.configurePlayers(s.getSessionId(), "Ahmad", "O", "Rasheed");
        assertTrue("Rasheed".equals(updated.getPlayerBySymbol(Symbol.X).getName()), "X should be Rasheed");
        assertTrue("Ahmad".equals(updated.getPlayerBySymbol(Symbol.O).getName()), "O should be Ahmad");

        service.submitMove(s.getSessionId(), "X", 0, 0);
        boolean threw = false;
        try {
            service.configurePlayers(s.getSessionId(), "A", "X", "B");
        } catch (GameException e) {
            threw = e.getCode() == ErrorCode.GAME_ALREADY_STARTED;
        }
        assertTrue(threw, "configurePlayers after move must throw GAME_ALREADY_STARTED");
    }

    private static void testAiNeverLosesAgainstFirstAvailable() {
        GameService service = newService();
        GameSession s = service.createGame("PVAI", "Tester", "X", "");
        while (s.getStatus() == GameStatus.IN_PROGRESS) {
            List<int[]> empties = s.getBoard().emptyCells();
            int[] pick = empties.get(0);
            s = service.submitMove(s.getSessionId(), "X", pick[0], pick[1]);
        }
        assertTrue(s.getStatus() != GameStatus.X_WON, "Minimax AI (O) must never lose");
        assertTrue(s.getScoreboard().getFinishedGames() == 1, "Scoreboard should record 1 finished game");

        GameSession restarted = service.restart(s.getSessionId());
        assertTrue(restarted.getScoreboard().getFinishedGames() == 1, "Restart must preserve scoreboard");
    }

    private static void testHttpServerRoundTrip() throws Exception {
        GameService service = newService();
        GameHttpServer server = new GameHttpServer(0, service);
        server.start();
        try {
            int port = server.getPort();
            String created = postJson("http://localhost:" + port + "/api/createGame",
                "{\"mode\":\"PVP\",\"player1Name\":\"Alice\",\"player1Symbol\":\"X\",\"player2Name\":\"Bob\"}");
            assertTrue(created.contains("\"success\":true"), "HTTP createGame should succeed");
            assertTrue(created.contains("\"mode\":\"PVP\""), "HTTP createGame should return PVP");
        } finally {
            server.stop(0);
        }
    }

    private static String postJson(String urlStr, String body) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) URI.create(urlStr).toURL().openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setDoOutput(true);
        try (OutputStream out = conn.getOutputStream()) {
            out.write(body.getBytes(StandardCharsets.UTF_8));
        }
        int status = conn.getResponseCode();
        assertTrue(status == 200, "Expected HTTP 200, got " + status);
        try (InputStream in = conn.getInputStream()) {
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[512];
            int n;
            while ((n = in.read(chunk)) != -1) {
                buf.write(chunk, 0, n);
            }
            return new String(buf.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static void assertTrue(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError(message);
        }
    }
}
