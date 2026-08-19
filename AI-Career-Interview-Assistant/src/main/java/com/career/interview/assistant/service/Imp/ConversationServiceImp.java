package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.model.Conversation;
import com.career.interview.assistant.model.ConversationSummary;
import com.career.interview.assistant.payload.ConversationMessageDTO;
import com.career.interview.assistant.payload.ConversationSummaryDTO;
import com.career.interview.assistant.repository.ConversationRepository;
import com.career.interview.assistant.repository.ConversationSummaryRepository;
import com.career.interview.assistant.service.ConversationService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConversationServiceImp implements ConversationService {

    private final ChatClient chatClient;
    private final ConversationSummaryRepository conversationSummaryRepository;
    private final ChatMemoryRepository chatMemoryRepository;
    private final ConversationRepository conversationRepository;

    @Override
    @Transactional
    public List<ConversationMessageDTO> getConversationMessages(String conversationId) {

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", "conversationId", conversationId));

        List<Message> messages = chatMemoryRepository.findByConversationId(conversation.getId());

        List<ConversationMessageDTO> conversationMessageDTOS = messages.stream()
                .map(message -> {

                    ConversationMessageDTO conversationMessageDTO = new ConversationMessageDTO();
                    conversationMessageDTO.setContent(message.getText());
                    conversationMessageDTO.setRole(message.getMessageType().name());
                    conversationMessageDTO.setCreatedAt(Instant.now());
                    return conversationMessageDTO;
                }).toList();

        return conversationMessageDTOS;
    }

    @Override
    @Transactional
    public ConversationSummaryDTO getConversationSummary(String conversationId) {

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", "conversationId", conversationId));

        ConversationSummary conversationSummary = conversationSummaryRepository.findByConversationId(conversation.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Summary", "conversationId", conversationId));

        ConversationSummaryDTO conversationSummaryDTO = new  ConversationSummaryDTO();
        conversationSummaryDTO.setConversationId(conversationSummary.getConversationId());
        conversationSummaryDTO.setSummary(conversationSummary.getSummary());
        conversationSummaryDTO.setUpdatedAt(conversationSummary.getUpdatedAt());
        return conversationSummaryDTO;
    }

    @Override
    @Transactional
    public ConversationSummaryDTO createConversationSummary(String conversationId) {

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", "conversationId", conversationId));

        List<Message> messages = chatMemoryRepository.findByConversationId(conversation.getId());

        String systemPrompt = """
                
                You are the Conversation Summary Engine for Nexora AI.
                
                Summarize the provided conversation accurately and concisely for future context.
                
                Generate answer using the following sections:
                
                - conversationId
                - summary
                - updatedAt
                
                Preserve:
                - Main goal
                - Important requirements and constraints
                - Confirmed decisions
                - Important technical context
                - Current state
                - Unresolved issues
                
                Rules:
                - Do not invent or assume information.
                - Do not change the user's meaning.
                - Remove repetition, greetings, and irrelevant details.
                - Keep only information useful for continuing the conversation.
                
                "Summarize the conversation according to the system instruction. Return only the summary."
                """;

        ConversationSummaryDTO conversationSummaryDTO = chatClient.prompt()
                .system(systemPrompt)
                .user("USER: Summarize the conversation according to the system instruction. Return only the summary.")
                .messages(messages)
                .options(
                        GoogleGenAiChatOptions.builder()
                                .model("gemini-3.5-flash-lite")
                                .maxTokens(500)
                                .temperature(0.2)
                )
                .call()
                .entity(ConversationSummaryDTO.class)
                ;
        ConversationSummary conversationSummary = new ConversationSummary();
        conversationSummary.setConversationId(conversation.getId());
        conversationSummary.setSummary(conversationSummaryDTO.getSummary());

        ConversationSummary savedConversationSummary = conversationSummaryRepository.save(conversationSummary);

        ConversationSummaryDTO conversationSummaryDTOSaved = new ConversationSummaryDTO();
        conversationSummaryDTOSaved.setId(conversationSummary.getId());
        conversationSummaryDTOSaved.setConversationId(savedConversationSummary.getConversationId());
        conversationSummaryDTOSaved.setSummary(savedConversationSummary.getSummary());
        conversationSummaryDTOSaved.setUpdatedAt(savedConversationSummary.getUpdatedAt());
        return conversationSummaryDTOSaved;
    }

    @Override
    public ConversationSummaryDTO updateConversationSummaryById(Long conversationSummaryId) {

        ConversationSummary conversationSummary = conversationSummaryRepository.findById(conversationSummaryId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", "conversationId", conversationSummaryId));

        List<Message> messages = chatMemoryRepository.findByConversationId(conversationSummary.getConversationId());

        String systemPrompt = """
                
                You are the Conversation Summary Engine for Nexora AI.
                
                Summarize the provided conversation accurately and concisely for future context.
                
                Generate answer using the following sections:
                
                - conversationId
                - summary
                - updatedAt
                
                Preserve:
                - Main goal
                - Important requirements and constraints
                - Confirmed decisions
                - Important technical context
                - Current state
                - Unresolved issues
                
                Rules:
                - Do not invent or assume information.
                - Do not change the user's meaning.
                - Remove repetition, greetings, and irrelevant details.
                - Keep only information useful for continuing the conversation.
                
                "Summarize the conversation according to the system instruction. Return only the summary."
                """;

        ConversationSummaryDTO conversationSummaryDTO = chatClient.prompt()
                .system(systemPrompt)
                .user("USER: Summarize the conversation according to the system instruction. Return only the summary.")
                .messages(messages)
                .options(
                        GoogleGenAiChatOptions.builder()
                                .model("gemini-3.5-flash-lite")
                                .maxTokens(500)
                                .temperature(0.2)
                )
                .call()
                .entity(ConversationSummaryDTO.class);
        conversationSummary.setSummary(conversationSummaryDTO.getSummary());

        ConversationSummary savedConversationSummary = conversationSummaryRepository.save(conversationSummary);

        ConversationSummaryDTO conversationSummaryDTOSaved = new ConversationSummaryDTO();
        conversationSummaryDTOSaved.setId(savedConversationSummary.getId());
        conversationSummaryDTOSaved.setConversationId(savedConversationSummary.getConversationId());
        conversationSummaryDTOSaved.setSummary(savedConversationSummary.getSummary());
        conversationSummaryDTOSaved.setUpdatedAt(savedConversationSummary.getUpdatedAt());
        return conversationSummaryDTOSaved;
    }
}