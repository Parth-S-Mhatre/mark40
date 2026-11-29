package Mark40.backend.controllers;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import Mark40.backend.dto.VideoRecommendationsResponse;
import Mark40.backend.security.CurrentUser;
import Mark40.backend.services.YouTubeRecommendationService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/repos/{repositoryId}/videos")
@RequiredArgsConstructor
public class YouTubeRecommendationController {

    private final CurrentUser currentUser;
    private final YouTubeRecommendationService recommendationService;

    @GetMapping
    public VideoRecommendationsResponse videos(
            @PathVariable UUID repositoryId,
            @RequestParam(defaultValue = "false") boolean refresh) {
        UUID userId = currentUser.require().getUser().getId();
        return recommendationService.getRecommendations(userId, repositoryId, refresh);
    }
}
