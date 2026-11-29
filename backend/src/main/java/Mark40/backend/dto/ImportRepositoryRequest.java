package Mark40.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ImportRepositoryRequest(
        @NotBlank @Size(max = 201) String fullName) {
}
