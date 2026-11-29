package Mark40.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateLearningPlanRequest(
        @NotBlank @Size(max = 300) String goal,
        @NotBlank @Size(max = 30) String experienceLevel) {
}
