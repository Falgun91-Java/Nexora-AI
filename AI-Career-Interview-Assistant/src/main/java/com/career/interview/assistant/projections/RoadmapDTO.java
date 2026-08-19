package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class RoadmapDTO implements ConversationResponse{
        String id;
        String roadmapSummary;
        List<String> matchedSkills;
        List<String> unmatchedSkills;
        List<String> skillImprovementSuggestions;
        List<String> projectSuggestions;
        String roadmapTimeline;
        String finalConclusion;

        @Override
        public void setConversationId(String conversationId) {
                this.id = conversationId;
        }
}