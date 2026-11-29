package Mark40.backend.services;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import Mark40.backend.dto.RecommendedVideo;
import Mark40.backend.dto.VideoRecommendationsResponse;
import Mark40.backend.entity.LearningPlanStatus;
import Mark40.backend.exceptions.NotFoundException;
import Mark40.backend.repository.LearningPlanRepository;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class YouTubeRecommendationService {

    private static final String SOURCE_TYPE = "youtube_metadata";
    private static final int MAX_SEARCH_RESULTS = 20;
    private static final int MAX_RECOMMENDATIONS = 12;
    private static final ParameterizedTypeReference<Map<String, Object>> RESPONSE_TYPE =
            new ParameterizedTypeReference<>() { };

    private final RestClient restClient;
    private final VectorStore vectorStore;
    private final RepoService repoService;
    private final LearningPlanRepository learningPlanRepository;
    private final YouTubeQuotaService youtubeQuotaService;
    private final String apiKey;

    public YouTubeRecommendationService(
            RestClient.Builder restClientBuilder,
            VectorStore vectorStore,
            RepoService repoService,
            LearningPlanRepository learningPlanRepository,
            YouTubeQuotaService youtubeQuotaService,
            @Value("${app.youtube.api-key:}") String apiKey) {
        this.restClient = restClientBuilder.baseUrl("https://www.googleapis.com/youtube/v3").build();
        this.vectorStore = vectorStore;
        this.repoService = repoService;
        this.learningPlanRepository = learningPlanRepository;
        this.youtubeQuotaService = youtubeQuotaService;
        this.apiKey = apiKey;
    }

    public VideoRecommendationsResponse getRecommendations(UUID userId, UUID repositoryId, boolean refresh) {
        log.info("Loading YouTube recommendations for repository {} (refresh={})", repositoryId, refresh);
        var repository = repoService.requireOwned(repositoryId, userId);
        var plan = learningPlanRepository
                .findFirstByUserIdAndRepositoryIdOrderByUpdatedAtDesc(userId, repositoryId)
                .orElseThrow(() -> new NotFoundException("Create a learning roadmap before loading video recommendations"));

        if (plan.getStatus() != LearningPlanStatus.READY || plan.getRoadmapJson() == null) {
            log.info("Skipping YouTube search for repository {} because its roadmap is not ready", repositoryId);
            return new VideoRecommendationsResponse(false, "Video recommendations are available after the roadmap is ready.", List.of());
        }

        String searchText = buildSearchText(repository.getFullName(), repository.getLanguage(), plan.getRoadmapJson());
        String youtubeQuery = buildYouTubeSearchQuery(repository.getFullName(), repository.getLanguage(), plan.getRoadmapJson());
        List<Document> cached = List.of();
        if (!refresh) {
            try {
                cached = searchVectorCache(repositoryId, searchText);
            } catch (Exception cacheException) {
                // A cache lookup is only an optimization; it must not prevent fresh YouTube search.
                log.warn("YouTube vector cache lookup failed for repository {} ({}): {}",
                        repositoryId, cacheException.getClass().getSimpleName(),
                        safeErrorMessage(cacheException));
            }
        }
        if (!cached.isEmpty()) {
            log.info("Returning {} cached YouTube recommendations for repository {}", cached.size(), repositoryId);
            return new VideoRecommendationsResponse(true, null, rankAndMap(cached));
        }
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("YouTube search skipped for repository {} because YOUTUBE_DATA_API_KEY is not configured", repositoryId);
            return new VideoRecommendationsResponse(false,
                    "YouTube recommendations need a server-side YOUTUBE_DATA_API_KEY.", List.of());
        }

        try {
            List<Document> candidates = searchVideos(userId, repositoryId, youtubeQuery);
            if (candidates.isEmpty()) {
                String fallbackQuery = buildFallbackVideoQuery(repository.getLanguage());
                if (!fallbackQuery.equals(youtubeQuery)) {
                    log.info("No videos matched roadmap topics for repository {}; trying a broad language query", repositoryId);
                    candidates = searchVideos(userId, repositoryId, fallbackQuery);
                }
            }
            log.info("YouTube search returned {} candidate videos for repository {}", candidates.size(), repositoryId);
            if (candidates.isEmpty()) {
                return new VideoRecommendationsResponse(true, "No relevant videos were found for this repository yet.", List.of());
            }

            String vectorRepoId = videoVectorRepoId(repositoryId);
            try {
                var filter = new FilterExpressionBuilder().eq("repoId", vectorRepoId).build();
                vectorStore.delete(filter);
                vectorStore.add(candidates);

                List<Document> ranked = searchVectorCache(repositoryId, searchText);
                return new VideoRecommendationsResponse(true, null,
                        rankAndMap(ranked.isEmpty() ? candidates : ranked));
            } catch (Exception cacheException) {
                // YouTube search results are already relevant and include view counts. Keep them
                // available if the optional NVIDIA embedding or pgvector cache is unavailable.
                log.warn("YouTube videos found for repository {}, but vector caching failed ({}): {}",
                        repositoryId, cacheException.getClass().getSimpleName(),
                        safeErrorMessage(cacheException));
                return new VideoRecommendationsResponse(true, null, rankAndMap(candidates));
            }
        } catch (YouTubeQuotaExceededException exception) {
            return new VideoRecommendationsResponse(false, exception.getMessage(), List.of());
        } catch (Exception exception) {
            log.warn("Could not load YouTube recommendations for repository {} ({}): {}",
                    repositoryId, exception.getClass().getSimpleName(), safeErrorMessage(exception));
            return new VideoRecommendationsResponse(false,
                    "YouTube recommendations could not be loaded. You can still use the roadmap and repository chat.", List.of());
        }
    }

    private List<Document> searchVideos(UUID userId, UUID repositoryId, String query) {
        YouTubeQuotaService.Reservation reservation = youtubeQuotaService.reserveSearch(userId);
        if (reservation == YouTubeQuotaService.Reservation.USER_LIMIT_REACHED) {
            throw new YouTubeQuotaExceededException(
                    "You have reached today's video search limit. Try again after the daily reset.");
        }
        if (reservation == YouTubeQuotaService.Reservation.GLOBAL_LIMIT_REACHED) {
            throw new YouTubeQuotaExceededException(
                    "Video recommendations have reached today's shared limit. Please try again after the daily reset.");
        }

        Map<String, Object> searchResponse = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/search")
                        .queryParam("part", "snippet")
                        .queryParam("type", "video")
                        .queryParam("maxResults", MAX_SEARCH_RESULTS)
                        .queryParam("order", "relevance")
                        .queryParam("videoEmbeddable", "true")
                        .queryParam("q", query)
                        .queryParam("key", apiKey)
                        .build())
                .retrieve()
                .body(RESPONSE_TYPE);

        List<?> items = searchResponse != null && searchResponse.get("items") instanceof List<?> result
                ? result : List.of();
        Map<String, Map<String, Object>> candidates = new LinkedHashMap<>();
        for (Object item : items) {
            Map<?, ?> result = asMap(item);
            Map<?, ?> id = asMap(result.get("id"));
            Map<?, ?> snippet = asMap(result.get("snippet"));
            String videoId = stringValue(id.get("videoId"));
            String title = stringValue(snippet.get("title"));
            if (videoId == null || title == null) continue;

            Map<?, ?> thumbnails = asMap(snippet.get("thumbnails"));
            Map<?, ?> thumbnail = asMap(thumbnails.get("high"));
            if (thumbnail.isEmpty()) thumbnail = asMap(thumbnails.get("medium"));
            if (thumbnail.isEmpty()) thumbnail = asMap(thumbnails.get("default"));

            Map<String, Object> metadata = new HashMap<>();
            metadata.put("videoId", videoId);
            metadata.put("title", title);
            metadata.put("description", defaultString(stringValue(snippet.get("description")), ""));
            metadata.put("channelTitle", defaultString(stringValue(snippet.get("channelTitle")), "YouTube"));
            metadata.put("thumbnailUrl", defaultString(stringValue(thumbnail.get("url")), ""));
            metadata.put("publishedAt", defaultString(stringValue(snippet.get("publishedAt")), ""));
            metadata.put("videoUrl", "https://www.youtube.com/watch?v=" + videoId);
            metadata.put("viewCount", 0L);
            candidates.put(videoId, metadata);
        }

        if (candidates.isEmpty()) return List.of();

        String ids = String.join(",", candidates.keySet());
        Map<String, Object> detailsResponse = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/videos")
                        .queryParam("part", "statistics")
                        .queryParam("id", ids)
                        .queryParam("key", apiKey)
                        .build())
                .retrieve()
                .body(RESPONSE_TYPE);

        if (detailsResponse != null && detailsResponse.get("items") instanceof List<?> detailItems) {
            for (Object item : detailItems) {
                Map<?, ?> detail = asMap(item);
                Map<?, ?> statistics = asMap(detail.get("statistics"));
                Map<String, Object> metadata = candidates.get(stringValue(detail.get("id")));
                if (metadata != null) metadata.put("viewCount", longValue(statistics.get("viewCount")));
            }
        }

        String vectorRepoId = videoVectorRepoId(repositoryId);
        return candidates.values().stream().map(metadata -> {
            Map<String, Object> vectorMetadata = new HashMap<>(metadata);
            vectorMetadata.put("repoId", vectorRepoId);
            vectorMetadata.put("sourceType", SOURCE_TYPE);
            vectorMetadata.put("parentRepoId", repositoryId.toString());
            String text = "Video title: " + metadata.get("title") + "\nDescription: " + metadata.get("description");
            return new Document(text, vectorMetadata);
        }).toList();
    }

    private List<Document> searchVectorCache(UUID repositoryId, String query) {
        var filter = new FilterExpressionBuilder().eq("repoId", videoVectorRepoId(repositoryId)).build();
        return vectorStore.similaritySearch(SearchRequest.builder()
                .query(query)
                .topK(MAX_RECOMMENDATIONS)
                .filterExpression(filter)
                .build());
    }

    private List<RecommendedVideo> rankAndMap(List<Document> documents) {
        if (documents.isEmpty()) return List.of();
        long maxViews = documents.stream()
                .mapToLong(document -> longValue(document.getMetadata().get("viewCount")))
                .max().orElse(0L);
        Instant now = Instant.now();
        List<RankedVideo> ranked = new ArrayList<>();

        for (int index = 0; index < documents.size(); index++) {
            Map<String, Object> metadata = documents.get(index).getMetadata();
            long views = longValue(metadata.get("viewCount"));
            double relevance = documents.size() == 1 ? 1.0 : 1.0 - (double) index / documents.size();
            double popularity = maxViews == 0 ? 0 : Math.log1p(views) / Math.log1p(maxViews);
            double freshness = freshnessScore(stringValue(metadata.get("publishedAt")), now);
            double score = 0.75 * relevance + 0.20 * popularity + 0.05 * freshness;
            ranked.add(new RankedVideo(score, new RecommendedVideo(
                    stringValue(metadata.get("videoId")),
                    stringValue(metadata.get("title")),
                    stringValue(metadata.get("description")),
                    stringValue(metadata.get("channelTitle")),
                    stringValue(metadata.get("thumbnailUrl")),
                    stringValue(metadata.get("videoUrl")),
                    views,
                    stringValue(metadata.get("publishedAt")))));
        }

        return ranked.stream().sorted(Comparator.comparingDouble(RankedVideo::score).reversed())
                .limit(MAX_RECOMMENDATIONS).map(RankedVideo::video).toList();
    }

    private static String buildSearchText(String repositoryName, String language, String roadmapJson) {
        StringBuilder text = new StringBuilder(repositoryName);
        if (language != null && !language.isBlank()) text.append(' ').append(language);
        try {
            var roadmap = tools.jackson.databind.json.JsonMapper.builder().build().readTree(roadmapJson);
            for (var concept : roadmap.path("concepts")) {
                if (concept.isString()) text.append(' ').append(concept.asString());
            }
            for (var module : roadmap.path("modules")) {
                text.append(' ').append(module.path("title").asString(""));
                for (var concept : module.path("concepts")) {
                    if (concept.isString()) text.append(' ').append(concept.asString());
                }
            }
        } catch (Exception ignored) {
            // Repository name and language remain sufficient for a basic video search.
        }
        String normalized = text.toString().replaceAll("\\s+", " ").trim();
        return normalized.length() > 400 ? normalized.substring(0, 400) : normalized;
    }

    private static String buildYouTubeSearchQuery(String repositoryName, String language, String roadmapJson) {
        var terms = new java.util.LinkedHashSet<String>();
        try {
            var roadmap = tools.jackson.databind.json.JsonMapper.builder().build().readTree(roadmapJson);
            for (var concept : roadmap.path("concepts")) {
                if (concept.isString()) addSearchTerm(terms, concept.asString(), 5);
            }
            for (var module : roadmap.path("modules")) {
                for (var concept : module.path("concepts")) {
                    if (concept.isString()) addSearchTerm(terms, concept.asString(), 5);
                }
                if (terms.size() < 5) addSearchTerm(terms, module.path("title").asString(""), 5);
            }
        } catch (Exception ignored) {
            // Language and repository name below still provide a useful fallback query.
        }
        addSearchTerm(terms, language, 7);
        String shortName = repositoryName.substring(repositoryName.lastIndexOf('/') + 1)
                .replaceAll("([a-z])([A-Z])", "$1 $2");
        addSearchTerm(terms, shortName, 7);
        return String.join("|", terms);
    }

    private static void addSearchTerm(java.util.Set<String> terms, String rawTerm, int maxTerms) {
        if (terms.size() >= maxTerms || rawTerm == null || rawTerm.isBlank()) return;
        String term = rawTerm.replace('|', ' ').replaceAll("[\\r\\n\\\"']", " ")
                .replaceAll("\\s+", " ").trim();
        if (term.length() > 70) term = term.substring(0, 70).trim();
        if (!term.isBlank()) terms.add(term);
    }

    private static String buildFallbackVideoQuery(String language) {
        return language == null || language.isBlank()
                ? "software development tutorial"
                : language.trim() + " programming tutorial";
    }

    private static final class YouTubeQuotaExceededException extends RuntimeException {
        private YouTubeQuotaExceededException(String message) {
            super(message);
        }
    }

    private static double freshnessScore(String publishedAt, Instant now) {
        try {
            long ageDays = Math.max(0, ChronoUnit.DAYS.between(Instant.parse(publishedAt), now));
            return Math.exp(-ageDays / 730.0);
        } catch (Exception ignored) {
            return 0.5;
        }
    }

    private static String videoVectorRepoId(UUID repositoryId) {
        // Separate namespace keeps YouTube metadata out of the existing repository-code retrieval filter.
        return "youtube:" + repositoryId;
    }

    private static Map<?, ?> asMap(Object value) {
        return value instanceof Map<?, ?> map ? map : Map.of();
    }

    private static String stringValue(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static String defaultString(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private String safeErrorMessage(Exception exception) {
        String message = exception.getMessage();
        if (message == null || message.isBlank()) return "no error message";
        // The key is sent as a YouTube query parameter. Never allow an HTTP exception to echo it
        // into application logs.
        return apiKey == null || apiKey.isBlank() ? message : message.replace(apiKey, "[redacted]");
    }

    private static long longValue(Object value) {
        if (value instanceof Number number) return number.longValue();
        if (value == null) return 0L;
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (NumberFormatException ignored) {
            return 0L;
        }
    }

    private record RankedVideo(double score, RecommendedVideo video) { }
}
