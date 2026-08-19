package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.*;
import com.career.interview.assistant.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/auths")
public class AuthController {

    private final SecurityContextRepository contextRepository =
            new HttpSessionSecurityContextRepository();

    private final AuthenticationManager authenticationManager;
    private final AuthService authService;

    @PostMapping("/signup")
    public ResponseEntity<RegisterResponse> signUp(@Valid @RequestBody RegisterRequest request) {

        log.info("Signup request received");
        RegisterResponse response = authService.signUp(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> signIn(
            @Valid @RequestBody LoginRequest loginRequest,
            HttpServletRequest httpServletRequest,
            HttpServletResponse httpServletResponse) {

        Authentication authentication;

        try {
            log.debug("Authentication is in processing...");
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword())
            );
        } catch (BadCredentialsException e) {

            Map<String, Object> map = new HashMap<>();
            map.put("error", "Bad Credentials");
            map.put("message", "Incorrect Username or Password");
            return new ResponseEntity<>(map, HttpStatus.UNAUTHORIZED);
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context,httpServletRequest,httpServletResponse);

        return ResponseEntity.status(HttpStatus.OK).body("Welcome back! You’ve signed in successfully.");
    }

    @GetMapping("/profile")
    public ResponseEntity<UserProfileDTO> getUserProfile(){

        UserProfileDTO userProfile = authService.getUserProfile();
        return ResponseEntity.status(HttpStatus.OK).body(userProfile);
    }

    @GetMapping("/conversation")
    public ResponseEntity<List<ConversationDTO>> getConversationByUser(){

        List<ConversationDTO> conversationDTO = authService.getConversationByUser();
        return ResponseEntity.status(HttpStatus.OK).body(conversationDTO);
    }
}