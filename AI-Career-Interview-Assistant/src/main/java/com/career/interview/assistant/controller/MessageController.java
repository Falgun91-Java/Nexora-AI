package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.ConversationMessageDTO;
import com.career.interview.assistant.service.ConverstionMessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/messages")
public class MessageController {

    private final ConverstionMessageService messageService;

    public MessageController(ConverstionMessageService messageService) {
        this.messageService = messageService;
    }

    @PostMapping("/conversations/{id}")
    public ResponseEntity<List<ConversationMessageDTO>> createConversationMessage
            (@PathVariable("id") String conversationId){

        List<ConversationMessageDTO> conversationMessageDTO = messageService.createConversationMessage(conversationId);
        return ResponseEntity.status(HttpStatus.CREATED).body(conversationMessageDTO);
    }
}