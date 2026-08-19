package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.OTPVerifyRequest;
import com.career.interview.assistant.payload.ResetPasswordRequest;
import com.career.interview.assistant.payload.SendEmailRequest;
import com.career.interview.assistant.service.OTPService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/v1/otps")
@RequiredArgsConstructor
public class OTPController {

    private final OTPService otpService;

    @PostMapping("/send")
    public ResponseEntity<String> sendOTP(@Valid @RequestBody SendEmailRequest emailRequest){

        String sendOTP = otpService.sendOTP(emailRequest);
        return ResponseEntity.status(HttpStatus.OK).body(sendOTP);
    }

    @PostMapping("/verification")
    public ResponseEntity<String> otpVerification(@Valid @RequestBody OTPVerifyRequest verifyRequest){

        log.debug("Email is : {}, and OTP is : {}", verifyRequest.getEmail(),verifyRequest.getEnteredOTP());
        String otpVerified = otpService.otpVerfication(verifyRequest);
        return new ResponseEntity<>(otpVerified, HttpStatus.OK);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(@Valid @RequestBody ResetPasswordRequest resetPasswordRequest){

        String reetPassword = otpService.resetPassword(resetPasswordRequest);
        return new ResponseEntity<>(reetPassword, HttpStatus.OK);
    }
}