package Mark40.backend.dto;

import java.time.Instant;
import java.util.UUID;

import Mark40.backend.entity.IndexStatus;

public record IndexStatusResponse(
        UUID id,
        IndexStatus indexStatus,
        int filesTotal,
        int filesProcessed,
        int chunkCount,
        Instant indexedAt,
        String errorMessage) {
}
