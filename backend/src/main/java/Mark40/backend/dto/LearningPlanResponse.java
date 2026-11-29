package Mark40.backend.dto;

import java.time.Instant;
import java.util.UUID;

import tools.jackson.databind.JsonNode;
import Mark40.backend.entity.LearningPlanStatus;

public record LearningPlanResponse(
        UUID id,
        UUID repositoryId,
        String goal,
        String experienceLevel,
        LearningPlanStatus status,
        JsonNode roadmap,
        String errorMessage,
        Instant createdAt,
        Instant updatedAt) {
}
