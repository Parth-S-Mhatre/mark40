package Mark40.backend.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import Mark40.backend.entity.CodeProposal;

public interface CodeProposalRepository extends JpaRepository<CodeProposal, UUID> {
    List<CodeProposal> findTop20ByUserIdAndRepositoryIdOrderByCreatedAtDesc(UUID userId, UUID repositoryId);
    Optional<CodeProposal> findByIdAndUserId(UUID id, UUID userId);
}
