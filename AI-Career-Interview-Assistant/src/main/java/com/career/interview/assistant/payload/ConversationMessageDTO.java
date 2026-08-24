package com.career.interview.assistant.payload;

import lombok.Data;

import java.time.Instant;

@Data
public class ConversationMessageDTO {

    private String id;
    private String role;
    private String content;
    private Instant createdAt;
}