package com.career.interview.assistant.payload;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class LoginResponse {

    private String jwtToken;
    private String userName;
    private String role;
    private LocalDateTime lastLoginTime;
}