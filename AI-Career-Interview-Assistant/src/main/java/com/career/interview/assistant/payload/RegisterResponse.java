package com.career.interview.assistant.payload;

import lombok.Data;

@Data
public class RegisterResponse {

    private String userName;
    private String email;
    private String phoneNumber;
}