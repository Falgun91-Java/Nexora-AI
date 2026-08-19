package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.APIException;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.payload.*;
import com.career.interview.assistant.repository.UserRepository;
import com.career.interview.assistant.service.OTPService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.aop.interceptor.SimpleTraceInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Year;
import java.util.List;

@Slf4j
@Service
public class OTPServiceImp implements OTPService {

    private final PasswordEncoder  passwordEncoder;
    private final AsyncService asyncService;
    private final SpringTemplateEngine templateEngine;

    private final String RESET_PASSWORD = "resetPassword:";
    private final String LIMIT_KEY = "LIMIT:";
    private final RestClient  restClient;
    private final UserRepository userRepository;
    private final Long OTP_EXPIRE;
    private static final  String OTP_KEY= "OTP:";
    private final RedisTemplate<String,String> redisTemplate;

    public OTPServiceImp(
            PasswordEncoder passwordEncoder, AsyncService asyncService, SpringTemplateEngine templateEngine, UserRepository userRepository,
            @Value("${otp.expire:default}") Long otpExpire,
            RedisTemplate<String, String> redisTemplate, RestClient restClient) {
        this.passwordEncoder = passwordEncoder;
        this.asyncService = asyncService;
        this.templateEngine = templateEngine;

        this.userRepository = userRepository;
        OTP_EXPIRE = otpExpire;
        this.redisTemplate = redisTemplate;
        this.restClient = restClient;
    }

    public String generatedOTP(){

        SecureRandom secureRandom = new SecureRandom();
        String generatedOTP = String.valueOf(secureRandom.nextInt(10000,99999));
        return generatedOTP;
    }

    @Override
    public String sendOTP(SendEmailRequest emailRequest) {

        String generatedOTP = this.generatedOTP();
        User user = userRepository.findByEmail(emailRequest.getEmail())
                .orElseThrow(() -> new APIException("Account doesn't exist,please create an account first."));

        String username = user.getUserName();

        String email =  user.getEmail();
        String otpKey = OTP_KEY + email;
        String limitKey = LIMIT_KEY + email;

        ValueOperations<String,String> operations = redisTemplate.opsForValue();

        if(operations.get(limitKey) != null){

            throw new APIException("OTP request limit exceeded. Please wait before requesting another verification code.");
        }
        operations.set(otpKey,generatedOTP, Duration.ofMinutes(OTP_EXPIRE));
        operations.set(limitKey,"true",Duration.ofMinutes(1));
        Context context = this.otpHtmlContext(username,generatedOTP,OTP_EXPIRE, Year.now().getValue());

        String htmlContent = templateEngine.process("otp-email",context);

        BravoMailSender bravoMailSender = BravoMailSender.builder()
                .sender(new Sender(
                        "Kadiya falgun","kadiyafalgun6@gmail.com"
                ))
                .to(
                        List.of(
                                Recipient.builder()
                                        .email(email)
                                        .build()
                        )
                )
                .htmlContent(htmlContent)
                .subject("Your Nexora AI verification code")
                .build();

        log.debug("Message sent to brevo third party service..");

        asyncService.sendAsyncOTP(bravoMailSender);
        return "OTP has sent successfully";
    }

    @Override
    public String otpVerfication(OTPVerifyRequest otpVerificationRequest) {

        String otpKey = OTP_KEY + otpVerificationRequest.getEmail();
        String resetPasswordKey = RESET_PASSWORD + otpVerificationRequest.getEmail();

        ValueOperations<String,String> operations = redisTemplate.opsForValue();

        try{

            Object generatedOTP = operations.get(otpKey);
            log.debug("Generated OTP : {}", generatedOTP);

            String enteredOTP = otpVerificationRequest.getEnteredOTP();

            if(enteredOTP.equals(generatedOTP)){

                operations.set(resetPasswordKey,"true");
                return "OTP has been verified";
            }
            else if(generatedOTP == null) {

                return "OTP has expired";
            }
            else{

                return "Invalid OTP";
            }
        }
        catch(NullPointerException e){

            return "OTP has expired";
        }
    }

    @Override
    @Transactional
    public String resetPassword(ResetPasswordRequest resetPasswordRequest) {

        User user = userRepository.findByEmail(resetPasswordRequest.getEmail())
                .orElseThrow(() -> new APIException("Account doesn't exist,please create an account first."));

        String resetPasswordKey = RESET_PASSWORD + resetPasswordRequest.getEmail();
        String newPassword = resetPasswordRequest.getNewPassword();
        String confirmPassword = resetPasswordRequest.getConfirmPassword();

        if(resetPasswordKey.isBlank()){

            throw new APIException("OTP verification is required");
        }
        if(!(newPassword.equals(confirmPassword))){

            throw new APIException("Passwords doesn't match");
        }
        String encodedPassword = passwordEncoder.encode(resetPasswordRequest.getConfirmPassword());
        user.setPassword(encodedPassword);
        User updatedUserPassword =  userRepository.save(user);

        return "Password has been reset successfully";
    }

    public Context otpHtmlContext(String username,String generatedOTP,Long otpExpire,Integer year){

        Context context = new Context();
        context.setVariable("USER_NAME",username);
        context.setVariable("OTP_CODE",generatedOTP);
        context.setVariable("EXPIRY_MINUTES",otpExpire);
        context.setVariable("CURRENT_YEAR",year);
        return context;
    }
}
