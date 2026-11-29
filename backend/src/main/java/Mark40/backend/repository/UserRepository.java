package Mark40.backend.repository;
import java.util.*;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import Mark40.backend.entity.User;


public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByGithubId(long githubId);
}
