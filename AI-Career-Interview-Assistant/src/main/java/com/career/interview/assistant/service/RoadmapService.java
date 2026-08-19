package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.UserPromptDTO;
import com.career.interview.assistant.payload.UserPromptResponse;
import com.career.interview.assistant.projections.*;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Flux;

public interface RoadmapService {
    RoadmapDTO generateRoadmapFromAssistant(ConversationDTO conversationDTO);
    AIInterviewDTO generateInterviewQuestions(ConversationDTO conversationDTO);
    ResumeAnalyzerDTO resumeAnalysis(MultipartFile userPrompt);
    ProjectSuggestionDTO generateSuggestionProjects(ConversationDTO conversationDTO);
    CodingReviewResponseDTO codingReview(ConversationDTO conversationDTO);
    APIReviewResponseDTO apiDesignReview(ConversationDTO conversationDTO);
    LinkedinSummaryResponse generateResponse(ConversationDTO conversationDTO);
    UserPromptResponse getConversationNameByLLM(UserPromptDTO userPrompt);
}