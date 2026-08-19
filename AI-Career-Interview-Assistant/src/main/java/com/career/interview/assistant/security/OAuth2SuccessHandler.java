package com.career.interview.assistant.security;

import com.career.interview.assistant.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class OAuth2SuccessHandler implements AuthenticationSuccessHandler {

    private final UserRepository userRepository;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {

        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");

        boolean userExists = userRepository.existsByEmail(email);

        if(!(userExists)){
            assert email != null;

            String message = URLEncoder.encode("Your Google account is authenticated, but you need to create a Nexora AI account first.",
                    StandardCharsets.UTF_8);

            response.sendRedirect("http://localhost:5173/signup?oauth=google&message=" + message);
            return;
        }
        response.sendRedirect("http://localhost:5173");
    }
}