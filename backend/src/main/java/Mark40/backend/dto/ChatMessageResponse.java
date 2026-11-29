package Mark40.backend.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import Mark40.backend.entity.MessageRole;

public record ChatMessageResponse(
        UUID id,
        MessageRole role,
        String content,
        List<CitationDto> citations,
        Instant createdAt) {
}