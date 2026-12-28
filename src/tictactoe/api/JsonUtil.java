package tictactoe.api;

import java.util.List;
import java.util.Map;
import tictactoe.error.ErrorCode;
import tictactoe.error.GameException;
import tictactoe.model.GameSession;
import tictactoe.model.Player;
import tictactoe.model.Symbol;

public final class JsonUtil {
    private JsonUtil() {}

    public static String escape(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                default:
                    if (c < 0x20) {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
            }
        }
        return sb.toString();
    }

    public static String quote(String s) {
        return "\"" + escape(s) + "\"";
    }

    public static String gameStateJson(GameSession s) {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        sb.append("\"success\":true,");
        sb.append("\"sessionId\":").append(quote(s.getSessionId())).append(",");
        sb.append("\"mode\":").append(quote(s.getMode().name())).append(",");
        sb.append("\"status\":").append(quote(s.getStatus().name())).append(",");
        sb.append("\"currentTurn\":").append(quote(s.getCurrentTurn().name())).append(",");
        sb.append("\"board\":").append(boardJson(s)).append(",");
        sb.append("\"players\":{");
        sb.append("\"X\":").append(playerJson(s.getPlayerBySymbol(Symbol.X))).append(",");
        sb.append("\"O\":").append(playerJson(s.getPlayerBySymbol(Symbol.O)));
        sb.append("},");
        sb.append("\"winner\":").append(s.getWinner() == null ? "null" : quote(s.getWinner().name())).append(",");
        sb.append("\"winningLine\":").append(winningLineJson(s.getWinningLine())).append(",");
        sb.append("\"scoreboard\":{");
        sb.append("\"xWins\":").append(s.getScoreboard().getXWins()).append(",");
        sb.append("\"oWins\":").append(s.getScoreboard().getOWins()).append(",");
        sb.append("\"draws\":").append(s.getScoreboard().getDraws()).append(",");
        sb.append("\"finishedGames\":").append(s.getScoreboard().getFinishedGames());
        sb.append("}");
        sb.append("}");
        return sb.toString();
    }

    private static String boardJson(GameSession s) {
        String[][] g = s.getBoard().toStringGrid();
        StringBuilder sb = new StringBuilder();
        sb.append("[");
        for (int r = 0; r < 3; r++) {
            if (r > 0) sb.append(",");
            sb.append("[");
            for (int c = 0; c < 3; c++) {
                if (c > 0) sb.append(",");
                sb.append(quote(g[r][c]));
            }
            sb.append("]");
        }
        sb.append("]");
        return sb.toString();
    }

    private static String playerJson(Player p) {
        if (p == null) return "null";
        return "{" + "\"name\":" + quote(p.getName()) + ",\"symbol\":" + quote(p.getSymbol().name()) + ",\"isComputer\":" + p.isComputer() + "}";
    }

    private static String winningLineJson(int[][] line) {
        if (line == null) return "null";
        StringBuilder sb = new StringBuilder();
        sb.append("[");
        for (int i = 0; i < line.length; i++) {
            if (i > 0) sb.append(",");
            sb.append("[").append(line[i][0]).append(",").append(line[i][1]).append("]");
        }
        sb.append("]");
        return sb.toString();
    }

    public static String errorJson(ErrorCode code, String message) {
        String msg = message == null ? code.getMessage() : message;
        return "{" +
            "\"success\":false," +
            "\"error\":{" +
                "\"code\":" + quote(code.name()) + "," +
                "\"status\":" + code.getStatus() + "," +
                "\"message\":" + quote(msg) +
            "}" +
        "}";
    }

    // Minimal flat JSON parser for this API's simple payloads.
    public static Map<String, Object> parseObject(String json) {
        try {
            SimpleJsonParser parser = new SimpleJsonParser(json);
            Object value = parser.parseValue();
            parser.ensureEnd();
            if (!(value instanceof Map)) {
                throw new GameException(ErrorCode.MALFORMED_REQUEST);
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> map = (Map<String, Object>) value;
            return map;
        } catch (GameException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new GameException(ErrorCode.MALFORMED_REQUEST);
        }
    }

    public static String getString(Map<String, Object> map, String key) {
        Object v = map.get(key);
        if (v == null) return null;
        if (v instanceof String) return (String) v;
        throw new GameException(ErrorCode.MALFORMED_REQUEST);
    }

    public static Integer getInt(Map<String, Object> map, String key) {
        Object v = map.get(key);
        if (v == null) return null;
        if (v instanceof Integer) return (Integer) v;
        if (v instanceof Long) {
            long l = (Long) v;
            if (l < Integer.MIN_VALUE || l > Integer.MAX_VALUE) throw new GameException(ErrorCode.MALFORMED_REQUEST);
            return (int) l;
        }
        if (v instanceof String) {
            try { return Integer.valueOf(((String) v).trim()); } catch (NumberFormatException e) { throw new GameException(ErrorCode.MALFORMED_REQUEST); }
        }
        throw new GameException(ErrorCode.MALFORMED_REQUEST);
    }

    // Very small JSON parser (objects, arrays, strings, numbers, true/false/null).
    static class SimpleJsonParser {
        static final int MAX_DEPTH = 64;

        private final String s;
        private int i;
        private int depth;

        SimpleJsonParser(String s) {
            this.s = s == null ? "" : s;
            this.i = 0;
        }

        void ensureEnd() {
            skipWs();
            if (i != s.length()) {
                throw new RuntimeException("trailing data");
            }
        }

        Object parseValue() {
            skipWs();
            if (i >= s.length()) throw new RuntimeException("empty");
            char c = s.charAt(i);
            if (c == '{' || c == '[') {
                if (++depth > MAX_DEPTH) throw new RuntimeException("nesting too deep");
                try {
                    return c == '{' ? parseObject() : parseArray();
                } finally {
                    depth--;
                }
            }
            if (c == '"') return parseString();
            if (c == 't') return parseLiteral("true", Boolean.TRUE);
            if (c == 'f') return parseLiteral("false", Boolean.FALSE);
            if (c == 'n') return parseLiteral("null", null);
            if (c == '-' || (c >= '0' && c <= '9')) return parseNumber();
            throw new RuntimeException("unexpected");
        }

        private Map<String, Object> parseObject() {
            java.util.LinkedHashMap<String, Object> map = new java.util.LinkedHashMap<String, Object>();
            expect('{');
            skipWs();
            if (peek('}')) { i++; return map; }
            while (true) {
                skipWs();
                String key = parseString();
                skipWs();
                expect(':');
                Object val = parseValue();
                map.put(key, val);
                skipWs();
                if (peek('}')) { i++; break; }
                expect(',');
            }
            return map;
        }

        private List<Object> parseArray() {
            java.util.ArrayList<Object> list = new java.util.ArrayList<Object>();
            expect('[');
            skipWs();
            if (peek(']')) { i++; return list; }
            while (true) {
                Object val = parseValue();
                list.add(val);
                skipWs();
                if (peek(']')) { i++; break; }
                expect(',');
            }
            return list;
        }

        private String parseString() {
            expect('"');
            StringBuilder sb = new StringBuilder();
            while (i < s.length()) {
                char c = s.charAt(i++);
                if (c == '"') return sb.toString();
                if (c == '\\') {
                    if (i >= s.length()) throw new RuntimeException("bad escape");
                    char e = s.charAt(i++);
                    switch (e) {
                        case '"': sb.append('"'); break;
                        case '\\': sb.append('\\'); break;
                        case '/': sb.append('/'); break;
                        case 'b': sb.append('\b'); break;
                        case 'f': sb.append('\f'); break;
                        case 'n': sb.append('\n'); break;
                        case 'r': sb.append('\r'); break;
                        case 't': sb.append('\t'); break;
                        case 'u':
                            if (i + 4 > s.length()) throw new RuntimeException("bad unicode");
                            int cp = Integer.parseInt(s.substring(i, i + 4), 16);
                            sb.append((char) cp);
                            i += 4;
                            break;
                        default: throw new RuntimeException("bad escape");
                    }
                } else {
                    sb.append(c);
                }
            }
            throw new RuntimeException("unterminated string");
        }

        private Object parseNumber() {
            int start = i;
            if (peek('-')) i++;
            while (i < s.length() && Character.isDigit(s.charAt(i))) i++;
            if (i < s.length() && s.charAt(i) == '.') {
                i++;
                while (i < s.length() && Character.isDigit(s.charAt(i))) i++;
            }
            if (i < s.length() && (s.charAt(i) == 'e' || s.charAt(i) == 'E')) {
                i++;
                if (i < s.length() && (s.charAt(i) == '+' || s.charAt(i) == '-')) i++;
                while (i < s.length() && Character.isDigit(s.charAt(i))) i++;
            }
            String num = s.substring(start, i);
            if (num.contains(".") || num.contains("e") || num.contains("E")) {
                return Double.valueOf(num);
            }
            try {
                long l = Long.parseLong(num);
                if (l >= Integer.MIN_VALUE && l <= Integer.MAX_VALUE) return Integer.valueOf((int) l);
                return Long.valueOf(l);
            } catch (NumberFormatException e) {
                throw new RuntimeException("bad number");
            }
        }

        private Object parseLiteral(String lit, Object value) {
            if (s.startsWith(lit, i)) {
                i += lit.length();
                return value;
            }
            throw new RuntimeException("bad literal");
        }

        private void skipWs() {
            while (i < s.length()) {
                char c = s.charAt(i);
                if (c == ' ' || c == '\n' || c == '\r' || c == '\t') i++; else break;
            }
        }

        private void expect(char c) {
            skipWs();
            if (i >= s.length() || s.charAt(i) != c) throw new RuntimeException("expected " + c);
            i++;
        }

        private boolean peek(char c) {
            return i < s.length() && s.charAt(i) == c;
        }
    }
}
