package Mark40.backend.services;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import Mark40.backend.dto.CodeProposalResponse;
import Mark40.backend.dto.CreateCodeProposalRequest;
import Mark40.backend.entity.CodeProposal;
import Mark40.backend.entity.CodeProposalStatus;
import Mark40.backend.entity.IndexStatus;
import Mark40.backend.exceptions.BadRequestException;
import Mark40.backend.exceptions.NotFoundException;
import Mark40.backend.repository.CodeProposalRepository;
import Mark40.backend.services.ai.CitationMapper;
import Mark40.backend.services.ai.CodeProposalGenerator;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CodeProposalService {

    private final CodeProposalRepository proposalRepository;
    private final RepoService repoService;
    private final CodeProposalGenerator proposalGenerator;
    private final CitationMapper citationMapper;

    public CodeProposalResponse create(UUID userId, UUID repositoryId, CreateCodeProposalRequest request) {
        var repository = repoService.requireOwned(repositoryId, userId);
        if (repository.getIndexStatus() != IndexStatus.READY) {
            throw new BadRequestException("Index this repository before generating a code proposal");
        }

        CodeProposal proposal = new CodeProposal();
        proposal.setUserId(userId);
        proposal.setRepositoryId(repositoryId);
        proposal.setTask(request.task().trim());
        proposal.setStatus(CodeProposalStatus.GENERATING);
        proposal = proposalRepository.save(proposal);
        proposalGenerator.generateAsync(proposal.getId());
        return toResponse(proposal);
    }

    public List<CodeProposalResponse> list(UUID userId, UUID repositoryId) {
        repoService.requireOwned(repositoryId, userId);
        return proposalRepository.findTop20ByUserIdAndRepositoryIdOrderByCreatedAtDesc(userId, repositoryId)
                .stream().map(this::toResponse).toList();
    }

    public CodeProposalResponse get(UUID userId, UUID proposalId) {
        CodeProposal proposal = proposalRepository.findByIdAndUserId(proposalId, userId)
                .orElseThrow(() -> new NotFoundException("Code proposal not found"));
        repoService.requireOwned(proposal.getRepositoryId(), userId);
        return toResponse(proposal);
    }

    private CodeProposalResponse toResponse(CodeProposal proposal) {
        return new CodeProposalResponse(
                proposal.getId(), proposal.getRepositoryId(), proposal.getTask(), proposal.getTitle(),
                proposal.getSummary(), proposal.getStatus(), proposal.getUnifiedDiff(),
                citationMapper.fromJson(proposal.getCitationsJson()), proposal.getErrorMessage(),
                proposal.getCreatedAt(), proposal.getUpdatedAt());
    }
}
