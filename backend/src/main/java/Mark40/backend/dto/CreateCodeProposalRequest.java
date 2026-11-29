package Mark40.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCodeProposalRequest(@NotBlank @Size(max = 1500) String task) {
}
