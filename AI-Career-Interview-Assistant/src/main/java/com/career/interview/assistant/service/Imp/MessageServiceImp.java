package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.enums.MessageRole;
import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.model.Conversation;
import com.career.interview.assistant.model.ConversationMessage;
import com.career.interview.assistant.payload.ConversationMessageDTO;
import com.career.interview.assistant.repository.ConversationRepository;
import com.career.interview.assistant.repository.MessageRepository;
import com.career.interview.assistant.service.ConverstionMessageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.messages.Message;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class MessageServiceImp implements ConverstionMessageService {

    private final MessageRepository messageRepository;
    private final ChatMemoryRepository chatMemoryRepository;
    private final ConversationRepository conversationRepository;


    @Override
    public List<ConversationMessageDTO> createConversationMessage(String conversationId) {

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation","conversationId",conversationId));

        List<Message> messages = chatMemoryRepository.findByConversationId(conversation.getId());

        List<ConversationMessage> conversationMessages = messages.stream()
                .map(message -> {

                    ConversationMessage conversationMessage = new ConversationMessage();
                    conversationMessage.setConversation(conversation);
                    conversationMessage.setContent(message.getText());
                    conversationMessage.setRole(MessageRole.valueOf(message.getMessageType().name()));
                    return conversationMessage;
                }).toList();
        messageRepository.saveAll(conversationMessages);

        List<ConversationMessageDTO> conversationMessageDTOS = conversationMessages.stream()
                .map(messageDTO -> {
                    ConversationMessageDTO conversationMessageDTO = new ConversationMessageDTO();
                    conversationMessageDTO.setContent(messageDTO.getContent());
                    conversationMessageDTO.setId(messageDTO.getId());
                    conversationMessageDTO.setRole(messageDTO.getRole().name());
                    conversationMessageDTO.setCreatedAt(messageDTO.getCreatedAt());
                    return conversationMessageDTO;}).toList();

        return conversationMessageDTOS;
    }
}