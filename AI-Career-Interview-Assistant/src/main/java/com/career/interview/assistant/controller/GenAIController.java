package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.UserProfileDTO;
import com.career.interview.assistant.payload.UserPromptDTO;
import com.career.interview.assistant.payload.UserPromptResponse;
import com.career.interview.assistant.projections.*;
import com.career.interview.assistant.service.RoadmapService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Slf4j
public class GenAIController {

    private final ObjectMapper objectMapper;
    private final RoadmapService roadmapService;

    @PostMapping("/roadmap-assistant")
    public ResponseEntity<RoadmapDTO> generateRoadmapAssistant(
            @RequestBody ConversationDTO conversationDTO){

        RoadmapDTO generatedRoadmap = roadmapService.
                generateRoadmapFromAssistant(conversationDTO);

        return ResponseEntity.status(HttpStatus.OK).body(roadmapDTOStream);
    }

    @PostMapping("/interview-assistant")
    public ResponseEntity<AIInterviewDTO> generateInterviewQueAssistant(
           @RequestBody ConversationDTO conversationDTO){

        AIInterviewDTO aiInterviewResponse = roadmapService.
                generateInterviewQuestions(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(aiInterviewResponse);
    }

    // change the endpoint so frontend need to use.

    @PostMapping(value = "/resume/analyzer",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeAnalyzerDTO> analyzeResumeAssistant(
            @RequestParam MultipartFile userPrompt){

        ResumeAnalyzerDTO resumeAnalysisResponse = roadmapService.
                resumeAnalysis(userPrompt);
        return ResponseEntity.status(HttpStatus.OK).body(resumeAnalysisResponse);
    }

    @PostMapping("/project-suggest")
    public ResponseEntity<ProjectSuggestionDTO> ProjectSuggestionAssistant(
           @RequestBody ConversationDTO conversationDTO){

        ProjectSuggestionDTO projectSuggestResponse = roadmapService.
                generateSuggestionProjects(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(projectSuggestResponse);
    }

    @PostMapping("/coding-review")
    public ResponseEntity<CodingReviewResponseDTO> codingReviewAssistant(
            @RequestBody ConversationDTO conversationDTO){

        CodingReviewResponseDTO codingReviewResponse = roadmapService.
                codingReview(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(codingReviewResponse);
    }

    @PostMapping("/api-review")
    public ResponseEntity<APIReviewResponseDTO> apiReviewFromAssistant(
            @RequestBody ConversationDTO conversationDTO){

        APIReviewResponseDTO apiReviewResponseDTO = roadmapService.
                apiDesignReview(conversationDTO);
        return new ResponseEntity<>(apiReviewResponseDTO, HttpStatus.OK);
    }

    @PostMapping("/profile-summary")
    public ResponseEntity<LinkedinSummaryResponse> generateProfileSummary(
           @RequestBody ConversationDTO conversationDTO){

        log.info("Request recevied from frontend!!");
        LinkedinSummaryResponse summaryResponse = roadmapService.
                generateResponse(conversationDTO);
        return ResponseEntity.status(HttpStatus.OK).body(summaryResponse);
    }

    @PostMapping("/written-conversation-name")
    public ResponseEntity<UserPromptResponse> getWrittenConversationName(@RequestBody UserPromptDTO userPrompt){

        UserPromptResponse writtenConversationName = roadmapService.getConversationNameByLLM(userPrompt);
        return ResponseEntity.status(HttpStatus.OK).body(writtenConversationName);
    }
}