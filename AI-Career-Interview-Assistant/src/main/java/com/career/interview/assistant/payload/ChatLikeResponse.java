package com.career.interview.assistant.payload;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ChatLikeResponse {

    private Long id;
    private String message;
    private LocalDateTime createOrRemoveTime;
}