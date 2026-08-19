package com.career.interview.assistant.security;

import com.career.interview.assistant.exception.APIException;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AuthUtility {

    private final UserRepository userRepository;

    private String authentication() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        Object principal = authentication.getPrincipal();

        String email;

        if(principal instanceof OidcUser oidcUser){

            email = oidcUser.getEmail();
        }
        else if(principal instanceof OAuth2User oAuth2User){

            email = oAuth2User.getAttribute("email");
        }
        else{
            log.debug("Manual authentication!!");
            email = authentication.getName();
        }
        return email;
    }

    public User getCurrentUser() {

        String loggedUser = this.authentication();

        User user = userRepository.findByEmail(loggedUser)
                .orElseThrow(() -> new APIException("User not found"));
        return user;
    }
}