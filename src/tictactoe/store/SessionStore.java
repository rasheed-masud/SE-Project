package tictactoe.store;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import tictactoe.model.GameSession;

public class SessionStore {
    private final Map<String, GameSession> sessions = new ConcurrentHashMap<String, GameSession>();
    private final Duration ttl;

    public SessionStore() {
        this(Duration.ofMinutes(60));
    }

    public SessionStore(Duration ttl) {
        this.ttl = ttl;
    }

    public void save(GameSession session) {
        session.touch();
        sessions.put(session.getSessionId(), session);
    }

    public GameSession load(String sessionId) {
        expireInactive();
        GameSession session = sessions.get(sessionId);
        if (session != null) {
            session.touch();
        }
        return session;
    }

    public void delete(String sessionId) {
        sessions.remove(sessionId);
    }

    public void expireInactive() {
        Instant now = Instant.now();
        for (Map.Entry<String, GameSession> entry : sessions.entrySet()) {
            GameSession session = entry.getValue();
            if (Duration.between(session.getLastActivity(), now).compareTo(ttl) > 0) {
                sessions.remove(entry.getKey());
            }
        }
    }

    public int size() {
        return sessions.size();
    }
}
