package Mark40.backend.services.ai;

import java.util.List;

import Mark40.backend.dto.CitationDto;

public record RetrievedContext(
        List<CitationDto> citations,
        String contextText) {
}