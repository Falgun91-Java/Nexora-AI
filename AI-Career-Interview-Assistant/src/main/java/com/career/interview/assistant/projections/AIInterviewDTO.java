package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class AIInterviewDTO implements  ConversationResponse{

        String id;
        String interviewSummary;
        List<InterviewQuestionAnswers> questionsAndAnswers;
        List<String> importantTopics;
        List<String> weakAreasToImprove;
        List<String> followUpQuestions;
        String finalRecommendations;

        @Override
        public void setConversationId(String conversationId) {
                this.id = conversationId;
        }
}