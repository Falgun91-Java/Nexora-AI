package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.ConversationMessageDTO;

import java.util.List;

public interface ConverstionMessageService {

    List<ConversationMessageDTO> createConversationMessage(String conversationId);
}