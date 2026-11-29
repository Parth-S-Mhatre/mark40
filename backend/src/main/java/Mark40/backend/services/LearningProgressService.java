package Mark40.backend.services;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import Mark40.backend.dto.LearningProgressResponse;
import Mark40.backend.entity.LearningPlanStatus;
import Mark40.backend.entity.LearningProgress;
import Mark40.backend.exceptions.BadRequestException;
import Mark40.backend.exceptions.NotFoundException;
import Mark40.backend.repository.LearningPlanRepository;
import Mark40.backend.repository.LearningProgressRepository;
import lombok.RequiredArgsConstructor;
import tools.jackson.databind.json.JsonMapper;

@Service
@RequiredArgsConstructor
public class LearningProgressService {

    private final LearningPlanRepository planRepository;
    private final LearningProgressRepository progressRepository;
    private final RepoService repoService;
    private final JsonMapper jsonMapper;

    public List<LearningProgressResponse> list(UUID userId, UUID planId) {
        var plan = requireOwnedReadyPlan(userId, planId);
        return progressRepository.findByUserIdAndPlanIdOrderByModuleIndexAsc(userId, plan.getId())
                .stream().map(this::toResponse).toList();
    }

    public LearningProgressResponse update(UUID userId, UUID planId, int moduleIndex, boolean completed) {
        var plan = requireOwnedReadyPlan(userId, planId);
        int moduleCount;
        try {
            moduleCount = jsonMapper.readTree(plan.getRoadmapJson()).path("modules").size();
        } catch (Exception exception) {
            throw new BadRequestException("The roadmap is not available for progress updates");
        }
        if (moduleIndex < 0 || moduleIndex >= moduleCount) {
            throw new BadRequestException("Roadmap module does not exist");
        }

        LearningProgress progress = progressRepository
                .findByUserIdAndPlanIdAndModuleIndex(userId, planId, moduleIndex)
                .orElseGet(LearningProgress::new);
        progress.setUserId(userId);
        progress.setPlanId(planId);
        progress.setModuleIndex(moduleIndex);
        progress.setCompleted(completed);
        return toResponse(progressRepository.save(progress));
    }

    private Mark40.backend.entity.LearningPlan requireOwnedReadyPlan(UUID userId, UUID planId) {
        var plan = planRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new NotFoundException("Learning plan not found"));
        repoService.requireOwned(plan.getRepositoryId(), userId);
        if (plan.getStatus() != LearningPlanStatus.READY || plan.getRoadmapJson() == null) {
            throw new BadRequestException("Learning progress is available after the roadmap is ready");
        }
        return plan;
    }

    private LearningProgressResponse toResponse(LearningProgress progress) {
        return new LearningProgressResponse(progress.getModuleIndex(), progress.isCompleted(), progress.getUpdatedAt());
    }
}
