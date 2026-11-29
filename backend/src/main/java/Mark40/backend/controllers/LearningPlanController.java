package Mark40.backend.controllers;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import Mark40.backend.dto.CreateLearningPlanRequest;
import Mark40.backend.dto.LearningPlanResponse;
import Mark40.backend.security.CurrentUser;
import Mark40.backend.services.LearningPlanService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LearningPlanController {

    private final CurrentUser currentUser;
    private final LearningPlanService learningPlanService;

    @PostMapping("/repos/{repositoryId}/learning-plan")
    public ResponseEntity<LearningPlanResponse> create(
            @PathVariable UUID repositoryId,
            @Valid @RequestBody CreateLearningPlanRequest request) {
        UUID userId = currentUser.require().getUser().getId();
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(learningPlanService.create(userId, repositoryId, request));
    }

    @GetMapping("/repos/{repositoryId}/learning-plan")
    public LearningPlanResponse latest(@PathVariable UUID repositoryId) {
        UUID userId = currentUser.require().getUser().getId();
        return learningPlanService.latest(userId, repositoryId);
    }

    @GetMapping("/learning-plans/{planId}")
    public LearningPlanResponse get(@PathVariable UUID planId) {
        UUID userId = currentUser.require().getUser().getId();
        return learningPlanService.get(userId, planId);
    }
}
