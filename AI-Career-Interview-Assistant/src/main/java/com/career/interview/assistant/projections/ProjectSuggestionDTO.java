package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class ProjectSuggestionDTO implements ConversationResponse{

        String id;
        String projectRecommendationSummary;
        List<String> recommendedProjects;
        List<String> suggestedTechnologies;
        List<String> learningOutcomes;
        String finalRecommendation;

        @Override
        public void setConversationId(String conversationId) {
                this.id = conversationId;
        }
}