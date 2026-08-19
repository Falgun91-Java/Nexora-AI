package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class CodingReviewResponseDTO implements ConversationResponse{

        String id;
        String reviewSummary;
        String requirementUnderstanding;
        List<String> strengths;
        List<String> issuesFound;
        List<String> codeRecommendations;
        List<String> securityConcerns;
        List<String> performanceImprovements;
        List<String> refactoringSuggestions;
        String codingReview;
        String finalSummary;

        @Override
        public void setConversationId(String conversationId) {
                this.id = conversationId;
        }
}