package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsServiceImp implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(@NonNull String username) throws UsernameNotFoundException {

        UserDetails user = userRepository.findByEmail(username)
                .orElseThrow(() -> new ResourceNotFoundException("User","emailId",username));
        return user;
    }
}