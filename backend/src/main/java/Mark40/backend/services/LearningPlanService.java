package Mark40.backend.services;

import java.util.Locale;
import java.util.UUID;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import Mark40.backend.dto.CreateLearningPlanRequest;
import Mark40.backend.dto.LearningPlanResponse;
import Mark40.backend.entity.IndexStatus;
import Mark40.backend.entity.LearningPlan;
import Mark40.backend.entity.LearningPlanStatus;
import Mark40.backend.exceptions.BadRequestException;
import Mark40.backend.exceptions.NotFoundException;
import Mark40.backend.repository.LearningPlanRepository;
import Mark40.backend.services.ai.LearningPlanGenerator;
import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@RequiredArgsConstructor
public class LearningPlanService {

    private final LearningPlanRepository learningPlanRepository;
    private final RepoService repoService;
    private final LearningPlanGenerator learningPlanGenerator;
    private final JsonMapper jsonMapper;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void failInterruptedGenerations() {
        var interrupted = learningPlanRepository.findAllByStatus(LearningPlanStatus.GENERATING);
        for (LearningPlan plan : interrupted) {
            plan.setStatus(LearningPlanStatus.FAILED);
            plan.setErrorMessage("Roadmap generation was interrupted by a backend restart. Retry to start it again.");
        }
        if (!interrupted.isEmpty()) {
            learningPlanRepository.saveAll(interrupted);
        }
    }

    public LearningPlanResponse create(UUID userId, UUID repositoryId, CreateLearningPlanRequest request) {
        var repository = repoService.requireOwned(repositoryId, userId);
        if (repository.getIndexStatus() != IndexStatus.READY) {
            throw new BadRequestException("Index this repository before creating a learning roadmap");
        }

        String level = request.experienceLevel().trim().toUpperCase(Locale.ROOT);
        if (!level.matches("BEGINNER|INTERMEDIATE|ADVANCED")) {
            throw new BadRequestException("Experience level must be beginner, intermediate, or advanced");
        }

        LearningPlan plan = new LearningPlan();
        plan.setUserId(userId);
        plan.setRepositoryId(repositoryId);
        plan.setGoal(request.goal().trim());
        plan.setExperienceLevel(level);
        plan.setStatus(LearningPlanStatus.GENERATING);
        plan = learningPlanRepository.save(plan);

        learningPlanGenerator.generateAsync(plan.getId());
        return toResponse(plan);
    }

    @Transactional(readOnly = true)
    public LearningPlanResponse latest(UUID userId, UUID repositoryId) {
        repoService.requireOwned(repositoryId, userId);
        return learningPlanRepository
                .findFirstByUserIdAndRepositoryIdOrderByUpdatedAtDesc(userId, repositoryId)
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public LearningPlanResponse get(UUID userId, UUID planId) {
        LearningPlan plan = learningPlanRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new NotFoundException("Learning plan not found"));
        repoService.requireOwned(plan.getRepositoryId(), userId);
        return toResponse(plan);
    }

    private LearningPlanResponse toResponse(LearningPlan plan) {
        JsonNode roadmap = null;
        if (plan.getRoadmapJson() != null && !plan.getRoadmapJson().isBlank()) {
            try {
                roadmap = jsonMapper.readTree(plan.getRoadmapJson());
            } catch (Exception ignored) {
                // A malformed stored response is exposed as absent; generation can be retried.
            }
        }
        return new LearningPlanResponse(
                plan.getId(), plan.getRepositoryId(), plan.getGoal(), plan.getExperienceLevel(),
                plan.getStatus(), roadmap, plan.getErrorMessage(), plan.getCreatedAt(), plan.getUpdatedAt());
    }
}
