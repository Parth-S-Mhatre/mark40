package Mark40.backend.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import Mark40.backend.entity.CodeProposalStatus;

public record CodeProposalResponse(
        UUID id,
        UUID repositoryId,
        String task,
        String title,
        String summary,
        CodeProposalStatus status,
        String unifiedDiff,
        List<CitationDto> citations,
        String errorMessage,
        Instant createdAt,
        Instant updatedAt) {
}
