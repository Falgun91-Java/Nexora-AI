package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class AIMockInterviewDTO{

    String interviewTimeline;
    List<QuestionsAnswers> questionAnswers;
    List<QuestionAndAnswerSummary> questionAnswerSummaries;
    List<String> answerRecommendations;
    String communicationFeedback;
    String interviewRating;
    String confidenceLevel;
}