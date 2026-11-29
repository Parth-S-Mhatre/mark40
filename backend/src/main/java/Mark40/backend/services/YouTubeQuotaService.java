package Mark40.backend.services;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Shared database-backed limits for YouTube search.list calls. */
@Service
public class YouTubeQuotaService {

    private static final ZoneId YOUTUBE_QUOTA_ZONE = ZoneId.of("America/Los_Angeles");
    private static final String GLOBAL_SCOPE = "GLOBAL";

    private final JdbcTemplate jdbcTemplate;
    private final int globalDailyLimit;
    private final int perUserDailyLimit;

    public YouTubeQuotaService(
            JdbcTemplate jdbcTemplate,
            @Value("${app.youtube.quota.global-search-calls:75}") int globalDailyLimit,
            @Value("${app.youtube.quota.per-user-search-calls:2}") int perUserDailyLimit) {
        this.jdbcTemplate = jdbcTemplate;
        this.globalDailyLimit = globalDailyLimit;
        this.perUserDailyLimit = perUserDailyLimit;
    }

    @PostConstruct
    void createUsageTable() {
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS youtube_search_usage (
                    quota_day DATE NOT NULL,
                    scope_key VARCHAR(80) NOT NULL,
                    call_count INTEGER NOT NULL DEFAULT 0 CHECK (call_count >= 0),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (quota_day, scope_key)
                )
                """);
    }

    /** Reserves one provider search call atomically across app instances. */
    @Transactional
    public Reservation reserveSearch(UUID userId) {
        LocalDate quotaDay = LocalDate.now(YOUTUBE_QUOTA_ZONE);
        if (!increment(quotaDay, GLOBAL_SCOPE, globalDailyLimit)) {
            return Reservation.GLOBAL_LIMIT_REACHED;
        }

        if (!increment(quotaDay, "USER:" + userId, perUserDailyLimit)) {
            decrement(quotaDay, GLOBAL_SCOPE);
            return Reservation.USER_LIMIT_REACHED;
        }

        return Reservation.ALLOWED;
    }

    private boolean increment(LocalDate quotaDay, String scopeKey, int limit) {
        List<Integer> result = jdbcTemplate.query("""
                INSERT INTO youtube_search_usage (quota_day, scope_key, call_count)
                VALUES (?, ?, 1)
                ON CONFLICT (quota_day, scope_key)
                DO UPDATE SET call_count = youtube_search_usage.call_count + 1,
                              updated_at = CURRENT_TIMESTAMP
                WHERE youtube_search_usage.call_count < ?
                RETURNING call_count
                """, (row, rowNumber) -> row.getInt(1), quotaDay, scopeKey, limit);
        return !result.isEmpty();
    }

    private void decrement(LocalDate quotaDay, String scopeKey) {
        jdbcTemplate.update("""
                UPDATE youtube_search_usage
                SET call_count = GREATEST(call_count - 1, 0), updated_at = CURRENT_TIMESTAMP
                WHERE quota_day = ? AND scope_key = ?
                """, quotaDay, scopeKey);
    }

    public enum Reservation {
        ALLOWED,
        USER_LIMIT_REACHED,
        GLOBAL_LIMIT_REACHED
    }
}
