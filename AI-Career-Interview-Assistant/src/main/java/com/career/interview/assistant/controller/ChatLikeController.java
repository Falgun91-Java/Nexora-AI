package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.ChatLikeRequest;
import com.career.interview.assistant.payload.ChatLikeResponse;
import com.career.interview.assistant.service.ChatLikeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/likes")
@RequiredArgsConstructor
public class ChatLikeController {

    private final ChatLikeService chatLikeService;

    @PostMapping("/messages/{id}")
    public ResponseEntity<ChatLikeResponse> createChatLike(
            @PathVariable("id") String messageId,
            @RequestBody ChatLikeRequest  chatLikeRequest){

        ChatLikeResponse chatLikeResponse = chatLikeService.createLike(messageId,chatLikeRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(chatLikeResponse);
    }

    @PutMapping("/{likeId}")
    public ResponseEntity<ChatLikeResponse> updateChatLikeById(
            @PathVariable Long likeId,
            @RequestBody ChatLikeRequest chatLikeRequest){

        ChatLikeResponse chatLikeResponse = chatLikeService.updateChatLikeById(likeId,chatLikeRequest);
        return ResponseEntity.ok(chatLikeResponse);
    }
}