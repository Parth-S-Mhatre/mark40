package Mark40.backend.services.github;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

import org.springframework.stereotype.Component;

/**
 * A small per-token limiter for GitHub's authenticated REST API core limit.
 * It spaces requests so one token makes no more than 5,000 requests per hour.
 */
@Component
public class GitHubRateLimiter {

    private static final int REQUESTS_PER_HOUR = 5_000;
    private static final long WINDOW_MILLIS = Duration.ofHours(1).toMillis();
    private static final long REQUEST_INTERVAL_MILLIS = WINDOW_MILLIS / REQUESTS_PER_HOUR;

    private final ConcurrentMap<String, TokenWindow> tokenWindows = new ConcurrentHashMap<>();

    /** Waits until a request for this token can be sent within the local hourly limit. */
    public void acquire(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            throw new IllegalArgumentException("GitHub access token must not be blank");
        }

        TokenWindow tokenWindow = tokenWindows.computeIfAbsent(tokenFingerprint(accessToken), key -> new TokenWindow());
        long waitMillis;
        synchronized (tokenWindow) {
            long now = System.currentTimeMillis();
            if (now - tokenWindow.windowStartedAt >= WINDOW_MILLIS) {
                tokenWindow.windowStartedAt = now;
                tokenWindow.requests = 0;
            }

            if (tokenWindow.requests >= REQUESTS_PER_HOUR) {
                waitMillis = WINDOW_MILLIS - (now - tokenWindow.windowStartedAt);
            } else {
                waitMillis = Math.max(0, tokenWindow.nextRequestAt - now);
                tokenWindow.requests++;
                tokenWindow.nextRequestAt = Math.max(now, tokenWindow.nextRequestAt) + REQUEST_INTERVAL_MILLIS;
            }
        }

        if (waitMillis > 0) {
            try {
                Thread.sleep(waitMillis);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("Interrupted while waiting for GitHub API rate limit", exception);
            }
        }
    }

    private String tokenFingerprint(String accessToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(accessToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    private static final class TokenWindow {
        private long windowStartedAt = System.currentTimeMillis();
        private long nextRequestAt;
        private int requests;
    }
}
