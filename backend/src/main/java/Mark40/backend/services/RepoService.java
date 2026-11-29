package Mark40.backend.services;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import Mark40.backend.dto.RepositoryResponse;
import Mark40.backend.dto.IndexStatusResponse;
import Mark40.backend.dto.RepositorySearchResult;
import Mark40.backend.exceptions.BadRequestException;
import Mark40.backend.entity.IndexStatus;
import Mark40.backend.entity.Repository;
import Mark40.backend.entity.User;
import Mark40.backend.exceptions.NotFoundException;
import Mark40.backend.repository.RepositoryRepository;
import Mark40.backend.services.github.GithubApiClient;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RepoService {

    private final RepositoryRepository repositoryRepository;
    private final UserService userService;
    private final GithubApiClient gitHubApiClient;

    @Transactional
    public List<RepositoryResponse> syncUserRepositories(UUID userId) {
        User user = userService.requiredById(userId);
        if (user == null) {
            throw new IllegalArgumentException("User not found: " + userId);
        }

        String accessToken = userService.decryptAccessToken(user);
        List<Map<String, Object>> githubRepositories = gitHubApiClient.getUserRepositories(accessToken);
        List<Repository> savedRepositories = new ArrayList<>();

        for (Map<String, Object> githubRepository : githubRepositories) {
            Long githubId = toLong(githubRepository.get("id"));
            if (githubId == null) {
                continue;
            }

            Repository repository = repositoryRepository
                    .findByUserIdAndGithubIdRepo(userId, githubId)
                    .orElseGet(Repository::new);

            String fullName = stringValue(githubRepository.get("full_name"));
            String owner = stringValue(githubRepository.get("owner") instanceof Map<?, ?> ownerData
                    ? ownerData.get("login") : null);
            repository.setUserId(userId);
            repository.setGithubIdRepo(githubId);
            repository.setOwner(owner);
            repository.setName(stringValue(githubRepository.get("name")));
            repository.setFullName(fullName);
            repository.setIsPrivate(Boolean.TRUE.equals(githubRepository.get("private")));
            repository.setDefaultBranch(stringValue(githubRepository.get("default_branch")));
            repository.setLanguage(stringValue(githubRepository.get("language")));
            repository.setHTMLUrl(stringValue(githubRepository.get("html_url")));
            repository.setDescription(stringValue(githubRepository.get("description")));
            if (repository.getIndexStatus() == null) {
                repository.setIndexStatus(IndexStatus.PENDING);
            }
            savedRepositories.add(repositoryRepository.save(repository));
        }

        return savedRepositories.stream().map(this::toResponse).toList();
    }

    @Transactional
    public List<RepositoryResponse> syncAndListRepos(UUID userId) {
        syncUserRepositories(userId);
        return listStored(userId);
    }

    @Transactional(readOnly = true)
    public List<RepositorySearchResult> searchAccessibleRepositories(UUID userId, String query) {
        String normalized = query == null ? "" : query.trim();
        if (normalized.length() < 2 || normalized.length() > 100) {
            throw new BadRequestException("Search must be between 2 and 100 characters");
        }

        User user = userService.requiredById(userId);
        if (user == null) {
            throw new NotFoundException("User not found");
        }
        String accessToken = userService.decryptAccessToken(user);

        return gitHubApiClient.searchRepositories(accessToken, normalized).stream()
                .map(this::toSearchResult)
                .filter(result -> result.githubRepoId() != null && result.fullName() != null)
                .toList();
    }

    @Transactional
    public RepositoryResponse importAccessibleRepository(UUID userId, String fullName) {
        String normalized = fullName == null ? "" : fullName.trim();
        String[] parts = normalized.split("/", -1);
        if (parts.length != 2 || !parts[0].matches("[A-Za-z0-9_.-]{1,100}")
                || !parts[1].matches("[A-Za-z0-9_.-]{1,100}")) {
            throw new BadRequestException("Repository must use the owner/name format");
        }

        User user = userService.requiredById(userId);
        if (user == null) {
            throw new NotFoundException("User not found");
        }
        String accessToken = userService.decryptAccessToken(user);
        Map<String, Object> details = gitHubApiClient.getRepositoryDetails(accessToken, parts[0], parts[1]);
        if (details == null || toLong(details.get("id")) == null) {
            throw new NotFoundException("Repository was not found or is not accessible to this GitHub account");
        }

        Long githubId = toLong(details.get("id"));
        Repository repository = repositoryRepository.findByUserIdAndGithubIdRepo(userId, githubId)
                .orElseGet(Repository::new);
        applyGithubRepository(userId, repository, details);
        return toResponse(repositoryRepository.save(repository));
    }

    @Transactional(readOnly = true)
    public List<RepositoryResponse> liststored(UUID userId) {
        return repositoryRepository.findAllByUserId(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RepositoryResponse> listStored(UUID userId) {
        return repositoryRepository.findByUserIdOrderByFullNameAsc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Repository requireOwned(UUID repoId, UUID userId) {
        return repositoryRepository.findByIdAndUserId(repoId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
    }

    @Transactional(readOnly = true)
    public IndexStatusResponse status(UUID repoId, UUID userId) {
        Repository repo = requireOwned(repoId, userId);
        return new IndexStatusResponse(
                repo.getId(),
                repo.getIndexStatus(),
                repo.getFilesTotal(),
                repo.getFilesProcessed(),
                repo.getChunkCount(),
                repo.getIndexedAt(),
                repo.getErrorMessage());
    }

    public RepositoryResponse toResponse(Repository repository) {
        return new RepositoryResponse(
                repository.getId(), repository.getGithubIdRepo(), repository.getOwner(),
                repository.getName(), repository.getFullName(), Boolean.TRUE.equals(repository.getIsPrivate()),
                repository.getDefaultBranch(), repository.getLanguage(), repository.getHTMLUrl(),
                repository.getDescription(), repository.getIndexStatus(), repository.getIndexedAt(),
                repository.getChunkCount(), repository.getFilesTotal(), repository.getFilesProcessed(),
                repository.getErrorMessage());
    }

    private static Long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        return value == null ? null : Long.parseLong(String.valueOf(value));
    }

    private RepositorySearchResult toSearchResult(Map<String, Object> githubRepository) {
        Map<?, ?> ownerData = githubRepository.get("owner") instanceof Map<?, ?> map ? map : Map.of();
        return new RepositorySearchResult(
                toLong(githubRepository.get("id")),
                stringValue(ownerData.get("login")),
                stringValue(githubRepository.get("name")),
                stringValue(githubRepository.get("full_name")),
                Boolean.TRUE.equals(githubRepository.get("private")),
                stringValue(githubRepository.get("default_branch")),
                stringValue(githubRepository.get("language")),
                stringValue(githubRepository.get("html_url")),
                stringValue(githubRepository.get("description")));
    }

    private void applyGithubRepository(UUID userId, Repository repository, Map<String, Object> githubRepository) {
        Map<?, ?> ownerData = githubRepository.get("owner") instanceof Map<?, ?> map ? map : Map.of();
        repository.setUserId(userId);
        repository.setGithubIdRepo(toLong(githubRepository.get("id")));
        repository.setOwner(stringValue(ownerData.get("login")));
        repository.setName(stringValue(githubRepository.get("name")));
        repository.setFullName(stringValue(githubRepository.get("full_name")));
        repository.setIsPrivate(Boolean.TRUE.equals(githubRepository.get("private")));
        repository.setDefaultBranch(stringValue(githubRepository.get("default_branch")));
        repository.setLanguage(stringValue(githubRepository.get("language")));
        repository.setHTMLUrl(stringValue(githubRepository.get("html_url")));
        repository.setDescription(stringValue(githubRepository.get("description")));
        if (repository.getIndexStatus() == null) {
            repository.setIndexStatus(IndexStatus.PENDING);
        }
    }

    private static String stringValue(Object value) {
        return value == null ? null : String.valueOf(value);
    }
}
