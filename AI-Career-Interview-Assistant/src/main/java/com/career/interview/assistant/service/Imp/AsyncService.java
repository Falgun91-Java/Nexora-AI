package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.payload.BravoMailSender;
import com.career.interview.assistant.payload.SendEmailRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AsyncService {

    private final String brevoAPIKey;
    private final RestClient restClient;

    public AsyncService(@Value("${brevo.api.key:default}") String brevoAPIKey,
                        RestClient restClient) {
        this.brevoAPIKey = brevoAPIKey;
        this.restClient = restClient;
    }

    @Async
    public void sendAsyncOTP(BravoMailSender bravoMailSender) {

        restClient.post()
                .uri("https://api.brevo.com/v3/smtp/email")
                .header("api-key",brevoAPIKey)
                .header("accept","application/json")
                .header("content-type","application/json")
                .body(bravoMailSender)
                .retrieve()
                .toBodilessEntity();
    }
}