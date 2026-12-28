package tictactoe.test;

import java.util.List;
import java.util.Map;
import tictactoe.api.JsonUtil;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.GameMode;
import tictactoe.model.GameSession;
import tictactoe.model.Symbol;

public class JsonUtilTest {
    public static void main(String[] args) {
        testEscapeAndQuote();
        testGameStateJsonRoundTrip();
        testErrorJson();
        testParseObjectRejectsBadInput();
        testDeepNestingLimit();
        testGetString();
        testGetInt();
        System.out.println("All JsonUtil tests passed!");
    }

    private static void testEscapeAndQuote() {
        String value = "quote:\" backslash:\\ newline:\n tab:\t control:" + (char) 1;
        Map<String, Object> parsed = JsonUtil.parseObject("{\"v\":" + JsonUtil.quote(value) + "}");
        check(value.equals(parsed.get("v")), "quoted string should round-trip through the parser");

        Map<String, Object> unicode = JsonUtil.parseObject("{\"v\":\"\\u0041\\u0042\"}");
        check("AB".equals(unicode.get("v")), "unicode escapes should be decoded");
    }

    private static void testGameStateJsonRoundTrip() {
        GameSession session = new GameSession("session-1", GameMode.PVP);
        session.setPlayerX(new tictactoe.model.Player("Alice", Symbol.X, false));
        session.setPlayerO(new tictactoe.model.Player("Bob", Symbol.O, false));
        session.getBoard().set(0, 0, Symbol.X);

        String json = JsonUtil.gameStateJson(session);
        Map<String, Object> parsed = JsonUtil.parseObject(json);
        check(Boolean.TRUE.equals(parsed.get("success")), "game state should report success true");
        check("session-1".equals(parsed.get("sessionId")), "sessionId should be serialized");
        check("PVP".equals(parsed.get("mode")), "mode should be serialized");
        check("IN_PROGRESS".equals(parsed.get("status")), "status should be serialized");
        check("X".equals(parsed.get("currentTurn")), "currentTurn should be serialized");
        check(parsed.get("winner") == null, "winner should be null while in progress");
        check(parsed.get("winningLine") == null, "winningLine should be null while in progress");

        @SuppressWarnings("unchecked")
        List<List<String>> board = (List<List<String>>) parsed.get("board");
        check("X".equals(board.get(0).get(0)), "board cell should be serialized");
        check("".equals(board.get(2).get(2)), "empty board cell should serialize as empty string");

        @SuppressWarnings("unchecked")
        Map<String, Object> players = (Map<String, Object>) parsed.get("players");
        @SuppressWarnings("unchecked")
        Map<String, Object> xPlayer = (Map<String, Object>) players.get("X");
        check("Alice".equals(xPlayer.get("name")), "player name should be serialized");
        check(Boolean.FALSE.equals(xPlayer.get("isComputer")), "isComputer flag should be serialized");

        @SuppressWarnings("unchecked")
        Map<String, Object> scoreboard = (Map<String, Object>) parsed.get("scoreboard");
        check(Integer.valueOf(0).equals(scoreboard.get("xWins")), "scoreboard should be serialized");
    }

    private static void testErrorJson() {
        Map<String, Object> parsed = JsonUtil.parseObject(JsonUtil.errorJson(ErrorCode.CELL_OCCUPIED, null));
        check(Boolean.FALSE.equals(parsed.get("success")), "error response should report success false");
        @SuppressWarnings("unchecked")
        Map<String, Object> error = (Map<String, Object>) parsed.get("error");
        check("CELL_OCCUPIED".equals(error.get("code")), "error code should be serialized");
        check(Integer.valueOf(409).equals(error.get("status")), "error status should be serialized");
        check(ErrorCode.CELL_OCCUPIED.getMessage().equals(error.get("message")),
            "default error message should be used when none is given");

        Map<String, Object> custom = JsonUtil.parseObject(
            JsonUtil.errorJson(ErrorCode.MALFORMED_REQUEST, "Request body is too large."));
        @SuppressWarnings("unchecked")
        Map<String, Object> customError = (Map<String, Object>) custom.get("error");
        check("Request body is too large.".equals(customError.get("message")),
            "custom error message should be serialized");
    }

    private static void testParseObjectRejectsBadInput() {
        expectMalformed("", "empty body");
        expectMalformed("[]", "array instead of object");
        expectMalformed("null", "null instead of object");
        expectMalformed("{bad", "unterminated object");
        expectMalformed("{\"a\":1} trailing", "trailing data");
        expectMalformed("{\"a\":}", "missing value");
        expectMalformed("{\"a\":\"unterminated}", "unterminated string");
        expectMalformed("{\"a\":01x}", "invalid number");
        expectMalformed("{\"a\":tru}", "invalid literal");
    }

    private static void testDeepNestingLimit() {
        StringBuilder deep = new StringBuilder("{\"a\":");
        for (int i = 0; i < 200; i++) {
            deep.append('[');
        }
        for (int i = 0; i < 200; i++) {
            deep.append(']');
        }
        deep.append('}');
        expectMalformed(deep.toString(), "deeply nested JSON");

        Map<String, Object> shallow = JsonUtil.parseObject("{\"a\":[[1]]}");
        check(shallow.containsKey("a"), "shallow nesting should parse");
    }

    private static void testGetString() {
        Map<String, Object> map = JsonUtil.parseObject("{\"s\":\"abc\",\"n\":5,\"b\":true,\"z\":null}");
        check("abc".equals(JsonUtil.getString(map, "s")), "string value should be returned");
        check(JsonUtil.getString(map, "missing") == null, "missing string should return null");
        check(JsonUtil.getString(map, "z") == null, "null string should return null");
        expectMalformedGetString(map, "n");
        expectMalformedGetString(map, "b");
    }

    private static void testGetInt() {
        Map<String, Object> map = JsonUtil.parseObject(
            "{\"i\":3,\"neg\":-2,\"str\":\" 7 \",\"float\":1.5,\"big\":3000000000,\"bad\":\"3.5\",\"word\":\"abc\",\"b\":true,\"z\":null}");
        check(Integer.valueOf(3).equals(JsonUtil.getInt(map, "i")), "integer value should be returned");
        check(Integer.valueOf(-2).equals(JsonUtil.getInt(map, "neg")), "negative integer should be returned");
        check(Integer.valueOf(7).equals(JsonUtil.getInt(map, "str")), "numeric string should be parsed");
        check(JsonUtil.getInt(map, "missing") == null, "missing int should return null");
        check(JsonUtil.getInt(map, "z") == null, "null int should return null");
        expectMalformedGetInt(map, "float");
        expectMalformedGetInt(map, "big");
        expectMalformedGetInt(map, "bad");
        expectMalformedGetInt(map, "word");
        expectMalformedGetInt(map, "b");
    }

    private static void expectMalformed(String json, String label) {
        try {
            JsonUtil.parseObject(json);
            throw new AssertionError("Expected MALFORMED_REQUEST for " + label);
        } catch (GameException e) {
            check(e.getCode() == ErrorCode.MALFORMED_REQUEST, label + " should throw MALFORMED_REQUEST");
        }
    }

    private static void expectMalformedGetString(Map<String, Object> map, String key) {
        try {
            JsonUtil.getString(map, key);
            throw new AssertionError("Expected MALFORMED_REQUEST for non-string field " + key);
        } catch (GameException e) {
            check(e.getCode() == ErrorCode.MALFORMED_REQUEST, "non-string field should throw MALFORMED_REQUEST");
        }
    }

    private static void expectMalformedGetInt(Map<String, Object> map, String key) {
        try {
            JsonUtil.getInt(map, key);
            throw new AssertionError("Expected MALFORMED_REQUEST for non-int field " + key);
        } catch (GameException e) {
            check(e.getCode() == ErrorCode.MALFORMED_REQUEST, "non-int field should throw MALFORMED_REQUEST");
        }
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("FAILED: " + message);
        }
    }
}
