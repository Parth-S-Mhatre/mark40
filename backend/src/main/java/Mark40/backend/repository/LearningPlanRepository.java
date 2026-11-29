package Mark40.backend.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import Mark40.backend.entity.LearningPlan;
import Mark40.backend.entity.LearningPlanStatus;

public interface LearningPlanRepository extends JpaRepository<LearningPlan, UUID> {
    Optional<LearningPlan> findFirstByUserIdAndRepositoryIdOrderByUpdatedAtDesc(UUID userId, UUID repositoryId);
    Optional<LearningPlan> findByIdAndUserId(UUID id, UUID userId);
    List<LearningPlan> findAllByStatus(LearningPlanStatus status);
}
