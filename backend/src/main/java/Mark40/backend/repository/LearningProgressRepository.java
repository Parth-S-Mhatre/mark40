package Mark40.backend.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import Mark40.backend.entity.LearningProgress;

public interface LearningProgressRepository extends JpaRepository<LearningProgress, UUID> {
    List<LearningProgress> findByUserIdAndPlanIdOrderByModuleIndexAsc(UUID userId, UUID planId);
    Optional<LearningProgress> findByUserIdAndPlanIdAndModuleIndex(UUID userId, UUID planId, int moduleIndex);
}
