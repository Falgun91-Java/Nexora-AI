package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.UserPromptDTO;
import com.career.interview.assistant.payload.UserPromptResponse;
import com.career.interview.assistant.projections.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactor.core.publisher.Flux;

import java.io.IOException;

public interface GenAIService {
    SseEmitter generateRoadmapFromAssistant(ConversationDTO conversationDTO) throws IOException;
    SseEmitter generateInterviewQuestions(ConversationDTO conversationDTO) throws IOException;
    SseEmitter resumeAnalysis(MultipartFile userPrompt,String conversationId) throws IOException;
    SseEmitter generateSuggestionProjects(ConversationDTO conversationDTO) throws IOException;
    SseEmitter codingReview(ConversationDTO conversationDTO) throws IOException;
    SseEmitter apiDesignReview(ConversationDTO conversationDTO) throws IOException;
    SseEmitter generateResponse(ConversationDTO conversationDTO) throws IOException;
    UserPromptResponse getConversationNameByLLM(UserPromptDTO userPrompt);
    SseEmitter askAnything(ConversationDTO conversationDTO) throws IOException;
}