package com.nexora.aicareer.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Fixes the "always redirects twice" bug: the old handler called
 * sendRedirect() for the signup case and then fell through to the home
 * redirect below it, so the browser received two Location responses.
 * The fix is simply to `return` immediately after each sendRedirect() —
 * there must be exactly one per request, never both.
 *
 * Existing JWT/session logic (whatever it currently is — cookie, header,
 * etc.) is untouched here; only the branching and null-safety changed.
 * Replace the two TODOs with your existing JWT issuance code.
 */
@Component
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final UserRepository userRepository; // your existing repository

    // Keep these configurable rather than hardcoded, so dev/stage/prod can
    // point at different frontend origins without a code change.
    @Value("${app.frontend.base-url:http://localhost:5173}")
    private String frontendBaseUrl;

    public OAuth2SuccessHandler(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                         HttpServletResponse response,
                                         Authentication authentication)
            throws IOException, ServletException {

        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();

        // 5. NULL-SAFE EMAIL — never blindly URL-encode a null. Some
        // providers/configurations can hand back a principal with no email
        // attribute; treat that as an authentication failure, not a crash.
        String email = oAuth2User.getAttribute("email");
        if (email == null || email.isBlank()) {
            // Application's existing error-handling convention — adjust to
            // match whatever pattern the rest of the app already uses
            // (e.g. a shared ErrorRedirectHandler). Never let a raw NPE or
            // stack trace reach the browser.
            response.sendRedirect(frontendBaseUrl + "/login?error=oauth_email_missing");
            return; // <-- exactly one redirect, then stop.
        }

        boolean userExists = userRepository.existsByEmail(email);

        // 4. CRITICAL FIX: this branch must `return` immediately after its
        // own redirect. Previously, execution fell through to the
        // unconditional redirect below, sending a second Location header
        // for the same request — which is what produced the wrong/blank
        // landing behavior in the browser.
        if (!userExists) {
            String encodedEmail = URLEncoder.encode(email, StandardCharsets.UTF_8);
            String signupUrl = frontendBaseUrl + "/signup?oauth=google&email=" + encodedEmail;
            response.sendRedirect(signupUrl);
            return; // <-- do NOT fall through to the home redirect below.
        }

        // TODO: keep your existing JWT/session issuance exactly as it is
        // today (e.g. set an HttpOnly cookie, or whatever the current
        // "successful authentication/JWT flow" already does). Nothing
        // about that logic needs to change for this fix.

        // 2. REGISTERED USER — browser must land on the real React app,
        // not a backend default-success page.
        response.sendRedirect(frontendBaseUrl);
        // (implicit return — end of method, so still exactly one redirect)
    }
}
