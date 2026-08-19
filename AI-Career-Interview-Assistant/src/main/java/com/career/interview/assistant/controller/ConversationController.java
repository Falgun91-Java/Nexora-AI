package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.ConversationMessageDTO;
import com.career.interview.assistant.payload.ConversationSummaryDTO;
import com.career.interview.assistant.service.ConversationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/conversations")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;

    @PostMapping("/{conversationId}")
    public ResponseEntity<ConversationSummaryDTO> createConversationSummary(@PathVariable String conversationId) {

        ConversationSummaryDTO conversationSummaryDTO = conversationService.createConversationSummary(conversationId);
        return ResponseEntity.status(HttpStatus.CREATED).body(conversationSummaryDTO);
    }

    @PutMapping("/{summaryId}")
    public ResponseEntity<ConversationSummaryDTO> updateConversationSummary(@PathVariable Long summaryId) {

        ConversationSummaryDTO conversationSummaryDTO = conversationService.updateConversationSummaryById(summaryId);
        return ResponseEntity.status(HttpStatus.OK).body(conversationSummaryDTO);
    }

    @GetMapping("/{conversationId}/messages")
    public ResponseEntity<List<ConversationMessageDTO>> getConversationMessages(@PathVariable String conversationId){

        List<ConversationMessageDTO> conversationMessageDTOS = conversationService.
                getConversationMessages(conversationId);
        return ResponseEntity.ok(conversationMessageDTOS);
    }

    @GetMapping("/{conversationId}/summaries")
    public ResponseEntity<ConversationSummaryDTO> getConversationSummary(@PathVariable String conversationId){

        ConversationSummaryDTO conversationSummaryDTO = conversationService.getConversationSummary(conversationId);
        return ResponseEntity.ok(conversationSummaryDTO);
    }
}