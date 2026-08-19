package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.ConversationMessageDTO;
import com.career.interview.assistant.payload.ConversationSummaryDTO;

import java.util.List;

public interface ConversationService {
    List<ConversationMessageDTO> getConversationMessages(String conversationId);
    ConversationSummaryDTO getConversationSummary(String conversationId);
    ConversationSummaryDTO createConversationSummary(String conversationId);
    ConversationSummaryDTO updateConversationSummaryById(Long conversationId);
}