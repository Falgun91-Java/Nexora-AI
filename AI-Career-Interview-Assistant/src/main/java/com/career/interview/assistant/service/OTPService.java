package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.OTPVerifyRequest;
import com.career.interview.assistant.payload.ResetPasswordRequest;
import com.career.interview.assistant.payload.SendEmailRequest;

public interface OTPService {
    String sendOTP(SendEmailRequest emailRequest);
    String otpVerfication(OTPVerifyRequest verifyRequest);
    String resetPassword(ResetPasswordRequest resetPasswordRequest);
}