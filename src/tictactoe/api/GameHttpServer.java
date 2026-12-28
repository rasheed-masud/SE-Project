package tictactoe.api;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import tictactoe.ai.AIOpponent;
import tictactoe.engine.GameRulesEngine;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.GameSession;
import tictactoe.store.SessionStore;

/**
 * Lightweight HTTP server exposing the Tic-Tac-Toe GameService JSON API.
 */
public class GameHttpServer {
    private static final int DEFAULT_PORT = 8080;
    private static final int MAX_BODY_BYTES = 16 * 1024;

    private final GameService service;
    private final HttpServer server;
    private final ExecutorService executor;

    public GameHttpServer(int port, GameService service) throws IOException {
        this.service = service;
        this.server = HttpServer.create(new InetSocketAddress(port), 0);
        this.executor = Executors.newVirtualThreadPerTaskExecutor();
        this.server.setExecutor(executor);
        this.server.createContext("/api/createGame", new ApiHandler("createGame"));
        this.server.createContext("/api/configurePlayers", new ApiHandler("configurePlayers"));
        this.server.createContext("/api/submitMove", new ApiHandler("submitMove"));
        this.server.createContext("/api/getState", new ApiHandler("getState"));
        this.server.createContext("/api/restartGame", new ApiHandler("restartGame"));
        this.server.createContext("/api/", new NotFoundApiHandler());
        this.server.createContext("/health", new HealthHandler());
    }

    public void start() {
        server.start();
    }

    public void stop(int delaySeconds) {
        server.stop(delaySeconds);
        executor.shutdownNow();
    }

    public int getPort() {
        return server.getAddress().getPort();
    }

    public static void main(String[] args) throws IOException {
        // Resolution order: command-line argument, then PORT env var (PaaS/Render/Railway/Fly), then 8080.
        String portValue = args.length > 0 ? args[0] : System.getenv("PORT");
        int port = DEFAULT_PORT;
        if (portValue != null && !portValue.trim().isEmpty()) {
            try {
                int parsed = Integer.parseInt(portValue.trim());
                if (parsed >= 0 && parsed <= 65535) {
                    port = parsed;
                }
            } catch (NumberFormatException ignored) {
                port = DEFAULT_PORT;
            }
        }

        GameRulesEngine rules = new GameRulesEngine();
        GameService service = new GameService(
            new SessionStore(),
            rules,
            new AIOpponent(rules)
        );
        GameHttpServer httpServer = new GameHttpServer(port, service);
        Runtime.getRuntime().addShutdownHook(new Thread(() -> httpServer.stop(0)));
        httpServer.start();
        System.out.println("Tic-Tac-Toe API server running on http://localhost:" + httpServer.getPort());
    }

    private class ApiHandler implements HttpHandler {
        private final String action;

        ApiHandler(String action) {
            this.action = action;
        }

        @Override
        public void handle(HttpExchange exchange) throws IOException {
            addCorsHeaders(exchange.getResponseHeaders());

            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJson(exchange, ErrorCode.UNSUPPORTED_OPERATION.getStatus(),
                    JsonUtil.errorJson(ErrorCode.UNSUPPORTED_OPERATION, "Use POST for this endpoint."));
                return;
            }

            try {
                String body;
                try (InputStream input = exchange.getRequestBody()) {
                    body = readBody(input);
                }
                Map<String, Object> payload = JsonUtil.parseObject(body);
                GameSession session = dispatch(action, payload);
                sendJson(exchange, 200, JsonUtil.gameStateJson(session));
            } catch (GameException e) {
                sendJson(exchange, e.getCode().getStatus(),
                    JsonUtil.errorJson(e.getCode(), e.getMessage()));
            } catch (RuntimeException e) {
                System.err.println("Unexpected error handling /api/" + action + ": " + e);
                sendJson(exchange, ErrorCode.INTERNAL_ERROR.getStatus(),
                    JsonUtil.errorJson(ErrorCode.INTERNAL_ERROR, null));
            }
        }
    }

    private class NotFoundApiHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            addCorsHeaders(exchange.getResponseHeaders());
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            sendJson(exchange, ErrorCode.UNSUPPORTED_OPERATION.getStatus(),
                JsonUtil.errorJson(ErrorCode.UNSUPPORTED_OPERATION, null));
        }
    }

    private class HealthHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            addCorsHeaders(exchange.getResponseHeaders());
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJson(exchange, ErrorCode.UNSUPPORTED_OPERATION.getStatus(),
                    JsonUtil.errorJson(ErrorCode.UNSUPPORTED_OPERATION, "Use GET for this endpoint."));
                return;
            }
            sendJson(exchange, 200, "{\"success\":true,\"status\":\"ok\"}");
        }
    }

    private GameSession dispatch(String action, Map<String, Object> payload) {
        if ("createGame".equals(action)) {
            return service.createGame(
                JsonUtil.getString(payload, "mode"),
                JsonUtil.getString(payload, "player1Name"),
                JsonUtil.getString(payload, "player1Symbol"),
                JsonUtil.getString(payload, "player2Name")
            );
        }
        if ("configurePlayers".equals(action)) {
            return service.configurePlayers(
                JsonUtil.getString(payload, "sessionId"),
                JsonUtil.getString(payload, "player1Name"),
                JsonUtil.getString(payload, "player1Symbol"),
                JsonUtil.getString(payload, "player2Name")
            );
        }
        if ("submitMove".equals(action)) {
            return service.submitMove(
                JsonUtil.getString(payload, "sessionId"),
                JsonUtil.getString(payload, "symbol"),
                JsonUtil.getInt(payload, "row"),
                JsonUtil.getInt(payload, "col")
            );
        }
        if ("getState".equals(action)) {
            return service.getState(JsonUtil.getString(payload, "sessionId"));
        }
        if ("restartGame".equals(action)) {
            return service.restart(JsonUtil.getString(payload, "sessionId"));
        }
        throw new GameException(ErrorCode.UNSUPPORTED_OPERATION);
    }

    private static void addCorsHeaders(Headers headers) {
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type");
    }

    private static String readBody(InputStream input) throws IOException {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] chunk = new byte[1024];
        int total = 0;
        int read;
        while ((read = input.read(chunk)) != -1) {
            total += read;
            if (total > MAX_BODY_BYTES) {
                throw new GameException(ErrorCode.MALFORMED_REQUEST,
                    "Request body is too large (max " + MAX_BODY_BYTES + " bytes).");
            }
            buffer.write(chunk, 0, read);
        }
        return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
    }

    private static void sendJson(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }
}
