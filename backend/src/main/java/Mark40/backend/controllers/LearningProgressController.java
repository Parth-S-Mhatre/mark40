package Mark40.backend.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import Mark40.backend.dto.LearningProgressResponse;
import Mark40.backend.dto.UpdateLearningProgressRequest;
import Mark40.backend.security.CurrentUser;
import Mark40.backend.services.LearningProgressService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/learning-plans/{planId}/progress")
@RequiredArgsConstructor
public class LearningProgressController {

    private final CurrentUser currentUser;
    private final LearningProgressService progressService;

    @GetMapping
    public List<LearningProgressResponse> list(@PathVariable UUID planId) {
        UUID userId = currentUser.require().getUser().getId();
        return progressService.list(userId, planId);
    }

    @PutMapping("/{moduleIndex}")
    public LearningProgressResponse update(
            @PathVariable UUID planId,
            @PathVariable int moduleIndex,
            @RequestBody UpdateLearningProgressRequest request) {
        UUID userId = currentUser.require().getUser().getId();
        return progressService.update(userId, planId, moduleIndex, request.completed());
    }
}
