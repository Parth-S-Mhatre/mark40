package Mark40.backend.dto;

import java.time.Instant;

public record LearningProgressResponse(int moduleIndex, boolean completed, Instant updatedAt) {
}
