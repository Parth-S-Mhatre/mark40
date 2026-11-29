package Mark40.backend.dto;

public record RepositorySearchResult(
        Long githubRepoId,
        String owner,
        String name,
        String fullName,
        boolean isPrivate,
        String defaultBranch,
        String language,
        String htmlUrl,
        String description) {
}
