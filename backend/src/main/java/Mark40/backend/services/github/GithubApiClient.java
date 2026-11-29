package Mark40.backend.services.github;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Component
public class GithubApiClient {

    private final RestClient restClient;
    private final GitHubRateLimiter rateLimiter;

    public GithubApiClient(RestClient.Builder restClientBuilder, GitHubRateLimiter rateLimiter) {
        this.rateLimiter = rateLimiter;
        this.restClient = restClientBuilder
                .baseUrl("https://api.github.com")
                .defaultHeader(HttpHeaders.ACCEPT, "application/vnd.github+json")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .build();
    }

    public List<Map<String, Object>> getUserRepositories(String accessToken) {
        List<Map<String, Object>> repositories = new java.util.ArrayList<>();

        for (int page = 1; page <= 10; page++) {
            rateLimiter.acquire(accessToken);
            List<Map<String, Object>> pageRepositories = restClient.get()
                    .uri("/user/repos?per_page=100&page={page}&sort=updated", page)
                    .headers(headers -> headers.setBearerAuth(accessToken))
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {});

            if (pageRepositories == null || pageRepositories.isEmpty()) {
                break;
            }

            repositories.addAll(pageRepositories);
        }

        return repositories;
    }

    public List<Map<String, Object>> searchRepositories(String accessToken, String query) {
        rateLimiter.acquire(accessToken);
        Map<String, Object> response = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/search/repositories")
                        .queryParam("q", query + " in:name,description")
                        .queryParam("sort", "updated")
                        .queryParam("per_page", 20)
                        .build())
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(new ParameterizedTypeReference<Map<String, Object>>() {});

        if (response == null || !(response.get("items") instanceof List<?> items)) {
            return List.of();
        }

        return items.stream()
                .filter(Map.class::isInstance)
                .map(item -> (Map<String, Object>) item)
                .toList();
    }

    public Map<String, Object> getRepositoryDetails(String accessToken, String owner, String repo) {
        rateLimiter.acquire(accessToken);
        return restClient.get()
                .uri("/repos/{owner}/{repo}", owner, repo)
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    public Map<String, Object> getFileContent(String accessToken, String owner, String repo, String path) {
        rateLimiter.acquire(accessToken);
        return restClient.get()
                .uri("/repos/{owner}/{repo}/contents/{path}", owner, repo, path)
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    public Map<String, Object> getRepoTree(String accessToken, String owner, String repo, String branch) {
        rateLimiter.acquire(accessToken);
        return restClient.get()
                .uri("/repos/{owner}/{repo}/git/trees/{branch}?recursive=1", owner, repo, branch)
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(new ParameterizedTypeReference<Map<String, Object>>() {});
    }
}
