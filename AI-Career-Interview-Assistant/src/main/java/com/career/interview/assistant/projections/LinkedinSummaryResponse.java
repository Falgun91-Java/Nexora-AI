package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class LinkedinSummaryResponse implements ConversationResponse{
        String id;
        String profileSummary;
        List<String> profileRecommendations;

        @Override
        public void setConversationId(String conversationId) {
                this.id = conversationId;
        }
}