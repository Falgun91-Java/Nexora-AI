package com.career.interview.assistant.payload;

import lombok.Data;

import java.util.List;

@Data
public class ConversationHistoryDTO {

    private String conversationId;
    private List<ConversationMessageDTO> messages;
}