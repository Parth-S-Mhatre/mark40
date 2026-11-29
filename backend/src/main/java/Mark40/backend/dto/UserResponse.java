package Mark40.backend.dto;

import java.util.UUID;

public record UserResponse(
    UUID id,
    String githubId,
    String githubUsername,
    String displayName,
    String avatarUrl
) {

    public UserResponse(UUID id, long githubId, String githubUsername, String displayName, String avatarUrl) {
        this(id, Long.toString(githubId), githubUsername, displayName, avatarUrl);
    }

    
}
