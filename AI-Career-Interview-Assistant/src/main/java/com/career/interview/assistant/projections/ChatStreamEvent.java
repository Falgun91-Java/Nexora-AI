package com.career.interview.assistant.projections;

public record ChatStreamEvent(

        String conversationId,
        String content
) {
}
