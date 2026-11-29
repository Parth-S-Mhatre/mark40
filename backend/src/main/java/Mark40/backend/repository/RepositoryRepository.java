package Mark40.backend.repository;

import Mark40.backend.entity.Repository;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;
import java.util.List;
import java.util.Optional;

public interface RepositoryRepository extends JpaRepository<Repository, UUID> {
    List<Repository> findAllByUserId(UUID userId);

    List<Repository> findByUserIdOrderByFullNameAsc(UUID userId);

    Optional<Repository> findByUserIdAndGithubIdRepo(UUID userId, Long githubIdRepo);

    Optional<Repository> findByIdAndUserId(UUID id, UUID userId);
}
