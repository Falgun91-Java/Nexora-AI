package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.UserPromptDTO;
import com.career.interview.assistant.payload.UserPromptResponse;
import com.career.interview.assistant.projections.*;
import com.career.interview.assistant.service.GenAIService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Slf4j
public class GenAIController {

    private final GenAIService genAIService;

    @PostMapping(value = "/roadmap-assistant",produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> generateRoadmapAssistant(
            @RequestBody ConversationDTO conversationDTO) throws IOException {

        SseEmitter generatedRoadmap = genAIService.
                generateRoadmapFromAssistant(conversationDTO);

        return ResponseEntity.status(HttpStatus.OK).body(generatedRoadmap);
    }

    @PostMapping(value = "/interview-assistant",produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> generateInterviewQueAssistant(
           @RequestBody ConversationDTO conversationDTO) throws IOException {

        SseEmitter aiInterviewResponse = genAIService.
                generateInterviewQuestions(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(aiInterviewResponse);
    }

    @PostMapping(value = "/resume/analyzer/{conversationId}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE,produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> analyzeResumeAssistant(
            @RequestParam MultipartFile userPrompt,
            @PathVariable String conversationId) throws IOException {

        log.info("Conversation id received: {}", conversationId);
        SseEmitter resumeAnalysisResponse = genAIService.resumeAnalysis(userPrompt,conversationId);
        return ResponseEntity.status(HttpStatus.OK).body(resumeAnalysisResponse);
    }

    @PostMapping(value = "/project-suggest",produces =  MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> ProjectSuggestionAssistant(
           @RequestBody ConversationDTO conversationDTO) throws IOException {

        SseEmitter projectSuggestResponse = genAIService.
                generateSuggestionProjects(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(projectSuggestResponse);
    }

    @PostMapping(value = "/coding-review",produces =   MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> codingReviewAssistant(
            @RequestBody ConversationDTO conversationDTO) throws IOException {

        SseEmitter codingReviewResponse = genAIService.
                codingReview(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(codingReviewResponse);
    }

    @PostMapping(value = "/api-review",produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> apiReviewFromAssistant(
            @RequestBody ConversationDTO conversationDTO) throws IOException {

        log.info("Request received from frontend!!");
        SseEmitter apiReviewResponseDTO = genAIService.
                apiDesignReview(conversationDTO);
        return new ResponseEntity<>(apiReviewResponseDTO, HttpStatus.OK);
    }

    @PostMapping(value = "/profile-summary",produces =   MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> generateProfileSummary(
           @RequestBody ConversationDTO conversationDTO) throws IOException {

        log.info("Request recevied from frontend!!");
        SseEmitter summaryResponse = genAIService.
                generateResponse(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(summaryResponse);
    }

    @PostMapping("/written-conversation-name")
    public ResponseEntity<UserPromptResponse> getWrittenConversationName(@RequestBody UserPromptDTO userPrompt){

        UserPromptResponse writtenConversationName = genAIService.getConversationNameByLLM(userPrompt);
        return ResponseEntity.status(HttpStatus.OK).body(writtenConversationName);
    }

    @PostMapping("/ask-anything")
    public ResponseEntity<SseEmitter> askAnything(@RequestBody ConversationDTO conversationDTO) throws IOException {

        SseEmitter askAnyResponse = genAIService.askAnything(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(askAnyResponse);
    }
}