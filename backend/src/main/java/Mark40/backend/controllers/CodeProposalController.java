package Mark40.backend.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import Mark40.backend.dto.CodeProposalResponse;
import Mark40.backend.dto.CreateCodeProposalRequest;
import Mark40.backend.security.CurrentUser;
import Mark40.backend.services.CodeProposalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CodeProposalController {

    private final CurrentUser currentUser;
    private final CodeProposalService proposalService;

    @PostMapping("/repos/{repositoryId}/code-proposals")
    public ResponseEntity<CodeProposalResponse> create(
            @PathVariable UUID repositoryId,
            @Valid @RequestBody CreateCodeProposalRequest request) {
        UUID userId = currentUser.require().getUser().getId();
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(proposalService.create(userId, repositoryId, request));
    }

    @GetMapping("/repos/{repositoryId}/code-proposals")
    public List<CodeProposalResponse> list(@PathVariable UUID repositoryId) {
        UUID userId = currentUser.require().getUser().getId();
        return proposalService.list(userId, repositoryId);
    }

    @GetMapping("/code-proposals/{proposalId}")
    public CodeProposalResponse get(@PathVariable UUID proposalId) {
        UUID userId = currentUser.require().getUser().getId();
        return proposalService.get(userId, proposalId);
    }
}
