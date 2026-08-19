package com.career.interview.assistant.payload;

import jakarta.validation.constraints.Email;
import lombok.Data;

@Data
public class SendEmailRequest {

    @Email(message = "Please enter a valid email address")
    private String email;
}