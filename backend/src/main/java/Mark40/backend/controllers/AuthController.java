package Mark40.backend.controllers;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import Mark40.backend.dto.UserResponse;
import Mark40.backend.entity.User;
import Mark40.backend.security.AppUserPrincipal;
import Mark40.backend.security.CurrentUser;
import lombok.RequiredArgsConstructor;
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final CurrentUser currentUser;
    private final CookieCsrfTokenRepository csrfTokenRepository;

    @GetMapping("/login-url")
    public Map<String, String> loginUrl() {
       return Map.of("url", "/oauth2/authorization/github");
    }

    @GetMapping("/csrf")
    public Map<String, String> csrfToken(HttpServletRequest request, HttpServletResponse response) {
        CsrfToken token = csrfTokenRepository.loadToken(request);
        if (token == null) {
            token = csrfTokenRepository.generateToken(request);
            csrfTokenRepository.saveToken(token, request, response);
        }
        return Map.of("headerName", token.getHeaderName(), "token", token.getToken());
    }

    @GetMapping ("/me")
    public ResponseEntity<UserResponse> me() {
    AppUserPrincipal principal = currentUser.require();
    User user = principal.getUser();
    return ResponseEntity.ok(new UserResponse(
        user.getId(),
        user.getGithubId(),
        user.getGithubUsername(),
        user.getDisplayName(),
        user.getAvatarUrl()
    ));
}
}
