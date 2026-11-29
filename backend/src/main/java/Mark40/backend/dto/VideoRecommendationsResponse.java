package Mark40.backend.dto;

import java.util.List;

public record VideoRecommendationsResponse(
        boolean available,
        String message,
        List<RecommendedVideo> videos) {
}
