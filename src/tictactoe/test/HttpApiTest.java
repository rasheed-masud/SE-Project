package tictactoe.test;

import java.io.OutputStream;
import java.io.PrintStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import tictactoe.ai.AIOpponent;
import tictactoe.api.GameHttpServer;
import tictactoe.api.GameService;
import tictactoe.api.JsonUtil;
import tictactoe.engine.GameRulesEngine;
import tictactoe.store.SessionStore;

public class HttpApiTest {
    private static final HttpClient CLIENT = HttpClient.newHttpClient();
    private static String baseUrl;

    public static void main(String[] args) throws Exception {
        GameHttpServer server = new GameHttpServer(0, newService());
        server.start();
        baseUrl = "http://localhost:" + server.getPort();
        try {
            testHealth();
            testCreateAndPlayFlow();
            testPvaiFlow();
            testValidationAndFallback();
        } finally {
            server.stop(0);
        }
        testUnexpectedErrorReturnsInternalError();
        System.out.println("All HTTP API tests passed!");
    }

    private static GameService newService() {
        GameRulesEngine rules = new GameRulesEngine();
        return new GameService(new SessionStore(), rules, new AIOpponent(rules));
    }

    private static void testHealth() throws Exception {
        HttpResponse<String> response = request("GET", "/health", null);
        check(response.statusCode() == 200, "GET /health should return 200");
        check(cors(response) != null, "health response should include CORS header");
        Map<String, Object> json = parse(response.body());
        check("ok".equals(json.get("status")), "health response should report status ok");
    }

    private static void testCreateAndPlayFlow() throws Exception {
        HttpResponse<String> created = post("/api/createGame",
            "{\"mode\":\"PvP\",\"player1Name\":\"Alice\",\"player1Symbol\":\"X\",\"player2Name\":\"Bob\"}");
        check(created.statusCode() == 200, "createGame should return 200");
        check(isJson(created), "createGame should return JSON content type");
        Map<String, Object> state = parse(created.body());
        check(Boolean.TRUE.equals(state.get("success")), "createGame should return success true");
        check("PVP".equals(state.get("mode")), "createGame should return mode PVP");
        String sessionId = (String) state.get("sessionId");
        check(sessionId != null && !sessionId.isEmpty(), "createGame should return a sessionId");

        HttpResponse<String> first = post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"X\",\"row\":0,\"col\":0}");
        check(first.statusCode() == 200, "first move should return 200");
        check("O".equals(parse(first.body()).get("currentTurn")), "turn should pass to O");

        assertError(post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"X\",\"row\":1,\"col\":1}"),
            409, "NOT_YOUR_TURN");
        assertError(post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"O\",\"row\":0,\"col\":0}"),
            409, "CELL_OCCUPIED");
        assertError(post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"O\",\"row\":5,\"col\":0}"),
            400, "CELL_OUT_OF_RANGE");

        post("/api/submitMove", "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"O\",\"row\":1,\"col\":0}");
        post("/api/submitMove", "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"X\",\"row\":0,\"col\":1}");
        post("/api/submitMove", "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"O\",\"row\":1,\"col\":1}");
        HttpResponse<String> winning = post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"X\",\"row\":0,\"col\":2}");
        check(winning.statusCode() == 200, "winning move should return 200");
        Map<String, Object> won = parse(winning.body());
        check("X_WON".equals(won.get("status")), "top row should win for X");
        check("X".equals(won.get("winner")), "winner should be X");
        check(won.get("winningLine") instanceof List, "winning line should be returned");
        @SuppressWarnings("unchecked")
        Map<String, Object> scoreboard = (Map<String, Object>) won.get("scoreboard");
        check(Integer.valueOf(1).equals(scoreboard.get("xWins")), "scoreboard should record X win");

        assertError(post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"O\",\"row\":2,\"col\":2}"),
            409, "GAME_ALREADY_FINISHED");

        HttpResponse<String> restarted = post("/api/restartGame", "{\"sessionId\":\"" + sessionId + "\"}");
        check(restarted.statusCode() == 200, "restartGame should return 200");
        Map<String, Object> restartedState = parse(restarted.body());
        check("IN_PROGRESS".equals(restartedState.get("status")), "restart should reset status");
        check("X".equals(restartedState.get("currentTurn")), "restart should reset turn to X");
        check(restartedState.get("winningLine") == null, "restart should clear winning line");
        @SuppressWarnings("unchecked")
        Map<String, Object> keptScoreboard = (Map<String, Object>) restartedState.get("scoreboard");
        check(Integer.valueOf(1).equals(keptScoreboard.get("xWins")), "restart should keep scoreboard");

        HttpResponse<String> stateResponse = post("/api/getState", "{\"sessionId\":\"" + sessionId + "\"}");
        check(stateResponse.statusCode() == 200, "getState should return 200");
        check(sessionId.equals(parse(stateResponse.body()).get("sessionId")), "getState should return same session");
    }

    private static void testPvaiFlow() throws Exception {
        HttpResponse<String> created = post("/api/createGame",
            "{\"mode\":\"PVAI\",\"player1Name\":\"Alice\",\"player1Symbol\":\"O\"}");
        check(created.statusCode() == 200, "PVAI createGame should return 200");
        Map<String, Object> state = parse(created.body());
        String sessionId = (String) state.get("sessionId");
        check("PVAI".equals(state.get("mode")), "mode should be PVAI");
        check("O".equals(state.get("currentTurn")), "human O should move after AI opener");
        @SuppressWarnings("unchecked")
        List<List<String>> board = (List<List<String>>) state.get("board");
        check("X".equals(board.get(0).get(0)), "AI X should open at (0,0)");
        check(countSymbol(board, "X") == 1 && countSymbol(board, "O") == 0, "only AI X should be on the board");

        HttpResponse<String> moved = post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"O\",\"row\":0,\"col\":1}");
        check(moved.statusCode() == 200, "human move should return 200");
        Map<String, Object> movedState = parse(moved.body());
        @SuppressWarnings("unchecked")
        List<List<String>> nextBoard = (List<List<String>>) movedState.get("board");
        check("O".equals(nextBoard.get(0).get(1)), "human O move should be placed");
        check(countSymbol(nextBoard, "X") == 2, "AI should have replied with a second X");
        check(countSymbol(nextBoard, "O") == 1, "human should still have one O");
        check("O".equals(movedState.get("currentTurn")), "turn should return to human O");
        check("IN_PROGRESS".equals(movedState.get("status")), "game should still be in progress");
    }

    private static void testValidationAndFallback() throws Exception {
        assertError(post("/api/createGame", "{oops"), 400, "MALFORMED_REQUEST");
        assertError(post("/api/createGame", ""), 400, "MALFORMED_REQUEST");
        assertError(post("/api/createGame", "[]"), 400, "MALFORMED_REQUEST");
        assertError(post("/api/createGame", "{\"mode\":\"PVP\"} trailing"), 400, "MALFORMED_REQUEST");
        assertError(post("/api/createGame", "{\"mode\":123}"), 400, "MALFORMED_REQUEST");
        assertError(post("/api/createGame", "{\"mode\":\"chess\"}"), 400, "INVALID_MODE");
        assertError(post("/api/getState", "{\"sessionId\":\"does-not-exist\"}"), 404, "GAME_NOT_FOUND");

        HttpResponse<String> created = post("/api/createGame",
            "{\"mode\":\"PVP\",\"player1Name\":\"Alice\",\"player1Symbol\":\"X\",\"player2Name\":\"Bob\"}");
        String sessionId = (String) parse(created.body()).get("sessionId");
        assertError(post("/api/submitMove", "{\"sessionId\":\"" + sessionId + "\"}"), 400, "MALFORMED_REQUEST");
        assertError(post("/api/submitMove",
            "{\"sessionId\":\"" + sessionId + "\",\"symbol\":\"X\",\"row\":\"abc\",\"col\":0}"),
            400, "MALFORMED_REQUEST");

        HttpResponse<String> unknown = post("/api/notARealEndpoint", "{}");
        assertError(unknown, 404, "UNSUPPORTED_OPERATION");
        check(cors(unknown) != null, "unknown /api endpoint should still include CORS header");
        check(isJson(unknown), "unknown /api endpoint should return JSON content type");

        HttpResponse<String> wrongMethod = request("GET", "/api/createGame", null);
        assertError(wrongMethod, 404, "UNSUPPORTED_OPERATION");
        check(cors(wrongMethod) != null, "wrong method response should include CORS header");

        HttpResponse<String> preflight = request("OPTIONS", "/api/createGame", null);
        check(preflight.statusCode() == 204, "OPTIONS should return 204");
        check("*".equals(cors(preflight)), "OPTIONS should allow the frontend origin");
        check(preflight.headers().firstValue("Access-Control-Allow-Methods").orElse("").contains("POST"),
            "OPTIONS should advertise POST");

        HttpResponse<String> unknownPreflight = request("OPTIONS", "/api/unknown", null);
        check(unknownPreflight.statusCode() == 204, "OPTIONS on unknown endpoint should return 204");

        StringBuilder big = new StringBuilder("{\"mode\":\"PVP\",\"player1Name\":\"");
        for (int i = 0; i < 20000; i++) {
            big.append('a');
        }
        big.append("\"}");
        HttpResponse<String> tooLarge = post("/api/createGame", big.toString());
        assertError(tooLarge, 400, "MALFORMED_REQUEST");
        @SuppressWarnings("unchecked")
        Map<String, Object> tooLargeError = (Map<String, Object>) parse(tooLarge.body()).get("error");
        check(String.valueOf(tooLargeError.get("message")).contains("too large"),
            "oversized body should explain the size limit");

        StringBuilder deep = new StringBuilder("{\"a\":");
        for (int i = 0; i < 100; i++) {
            deep.append('[');
        }
        for (int i = 0; i < 100; i++) {
            deep.append(']');
        }
        deep.append('}');
        assertError(post("/api/createGame", deep.toString()), 400, "MALFORMED_REQUEST");
    }

    private static void testUnexpectedErrorReturnsInternalError() throws Exception {
        GameService failing = new GameService(new SessionStore(), new GameRulesEngine(),
            new AIOpponent(new GameRulesEngine())) {
            @Override
            public synchronized tictactoe.model.GameSession createGame(
                    String modeValue, String p1Name, String p1Symbol, String p2Name) {
                throw new IllegalStateException("simulated failure");
            }
        };
        GameHttpServer server = new GameHttpServer(0, failing);
        server.start();
        String previousBase = baseUrl;
        baseUrl = "http://localhost:" + server.getPort();
        PrintStream previousErr = System.err;
        try {
            System.setErr(new PrintStream(OutputStream.nullOutputStream()));
            HttpResponse<String> response = post("/api/createGame",
                "{\"mode\":\"PVP\",\"player1Name\":\"Alice\",\"player1Symbol\":\"X\",\"player2Name\":\"Bob\"}");
            assertError(response, 500, "INTERNAL_ERROR");
            check(cors(response) != null, "internal error response should include CORS header");
        } finally {
            System.setErr(previousErr);
            baseUrl = previousBase;
            server.stop(0);
        }
    }

    private static HttpResponse<String> post(String path, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + path))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build();
        return CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private static HttpResponse<String> request(String method, String path, String body) throws Exception {
        HttpRequest.BodyPublisher publisher = body == null
            ? HttpRequest.BodyPublishers.noBody()
            : HttpRequest.BodyPublishers.ofString(body);
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + path))
            .header("Content-Type", "application/json")
            .method(method, publisher)
            .build();
        return CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private static void assertError(HttpResponse<String> response, int expectedStatus, String expectedCode) {
        check(response.statusCode() == expectedStatus,
            "expected HTTP " + expectedStatus + " but was " + response.statusCode() + " body=" + response.body());
        check(isJson(response), "error response should be JSON");
        Map<String, Object> json = parse(response.body());
        check(Boolean.FALSE.equals(json.get("success")), "error response should have success false");
        @SuppressWarnings("unchecked")
        Map<String, Object> error = (Map<String, Object>) json.get("error");
        check(error != null, "error response should contain an error object");
        check(expectedCode.equals(error.get("code")),
            "expected error code " + expectedCode + " but was " + error.get("code") + " body=" + response.body());
        check(Integer.valueOf(expectedStatus).equals(error.get("status")),
            "error status field should match HTTP status");
        check(cors(response) != null, "error response should include CORS header");
    }

    private static String cors(HttpResponse<String> response) {
        return response.headers().firstValue("Access-Control-Allow-Origin").orElse(null);
    }

    private static boolean isJson(HttpResponse<String> response) {
        String type = response.headers().firstValue("Content-Type").orElse("");
        return type.startsWith("application/json");
    }

    private static Map<String, Object> parse(String body) {
        return JsonUtil.parseObject(body);
    }

    private static int countSymbol(List<List<String>> board, String symbol) {
        int count = 0;
        for (List<String> row : board) {
            for (String cell : row) {
                if (symbol.equals(cell)) {
                    count++;
                }
            }
        }
        return count;
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("FAILED: " + message);
        }
    }
}
