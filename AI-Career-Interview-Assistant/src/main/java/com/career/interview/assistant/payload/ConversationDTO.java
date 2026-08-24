package com.career.interview.assistant.payload;

import lombok.Data;

@Data
public class ConversationDTO {

    private String id;
    private String userPrompt;
    private String feature_type;
}