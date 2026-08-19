package com.career.interview.assistant.payload;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ConversationSummaryDTO {

    private Long id;
    private String conversationId;
    private String summary;
    private LocalDateTime updatedAt;
}