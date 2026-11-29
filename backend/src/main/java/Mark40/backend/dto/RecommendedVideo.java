package Mark40.backend.dto;

public record RecommendedVideo(
        String videoId,
        String title,
        String description,
        String channelTitle,
        String thumbnailUrl,
        String videoUrl,
        long viewCount,
        String publishedAt) {
}
