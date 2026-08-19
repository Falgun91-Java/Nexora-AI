package com.career.interview.assistant.payload;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class OTPVerifyRequest {

    @Email(message = "demo123@gmail.com <-- format mandatory!!")
    @NotBlank(message = "Email is required!!")
    private String email;

    @NotNull(message = "OTP can't be empty!!")
    private String enteredOTP;
}