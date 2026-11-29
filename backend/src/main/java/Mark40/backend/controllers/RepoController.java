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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import Mark40.backend.dto.ImportRepositoryRequest;
import Mark40.backend.dto.IndexStatusResponse;
import Mark40.backend.dto.RepositoryResponse;
import Mark40.backend.dto.RepositorySearchResult;
import Mark40.backend.entity.Repository;
import Mark40.backend.security.AppUserPrincipal;
import Mark40.backend.security.CurrentUser;
import Mark40.backend.services.RepoService;
import Mark40.backend.services.indexing.IndexingService;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/repos")
@RequiredArgsConstructor
public class RepoController {

    private final CurrentUser currentUser;
    private final RepoService repoService;

    private final IndexingService indexingService;

    @GetMapping
    public List<RepositoryResponse> list(
            @RequestParam(name = "refresh", defaultValue = "true") boolean refresh) {
        UUID userId = authenticatedUserId();
        if (refresh) {
            return repoService.syncAndListRepos(userId);
        }
        return repoService.listStored(userId);
    }

    @GetMapping("/search")
    public List<RepositorySearchResult> search(@RequestParam String q) {
        UUID userId = authenticatedUserId();
        return repoService.searchAccessibleRepositories(userId, q);
    }

    @PostMapping("/import")
    public RepositoryResponse importRepository(@Valid @RequestBody ImportRepositoryRequest request) {
        UUID userId = authenticatedUserId();
        return repoService.importAccessibleRepository(userId, request.fullName());
    }

    @GetMapping("/{id}")
    public RepositoryResponse get(@PathVariable UUID id) {
        UUID userId = authenticatedUserId();
        return repoService.toResponse(repoService.requireOwned(id, userId));
    }

    @PostMapping("/{id}/index")
    public ResponseEntity<RepositoryResponse> index(@PathVariable UUID id) {
        UUID userId = authenticatedUserId();
        Repository repo = indexingService.startIndexing(id, userId);
        indexingService.indexAsync(id, userId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(repoService.toResponse(repo));
    }

    @GetMapping("/{id}/status")
    public IndexStatusResponse status(@PathVariable UUID id) {
        UUID userId = authenticatedUserId();
        return repoService.status(id, userId);
    }

    private UUID authenticatedUserId() {
        AppUserPrincipal principal = currentUser.require();
        return principal.getUser().getId();
    }

}
