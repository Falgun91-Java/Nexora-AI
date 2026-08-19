package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class APIReviewResponseDTO implements ConversationResponse{

        String id;
        String apiReviewSummary;
        List<String> strengths;
        List<String> issuesFound;
        List<String> restBestPractices;
        List<String> securityRecommendations;
        List<String> productionImprovements;
        String finalRecommendation;

        @Override
        public void setConversationId(String conversationId) {
                this.id = conversationId;
        }
}