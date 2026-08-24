package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.ChatLikeRequest;
import com.career.interview.assistant.payload.ChatLikeResponse;

public interface ChatLikeService {
    ChatLikeResponse createLike(String messageId, ChatLikeRequest chatLikeRequest);
    ChatLikeResponse updateChatLikeById(Long likeId,ChatLikeRequest chatLikeRequest);
}