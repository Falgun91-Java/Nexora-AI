package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.model.ChatLike;
import com.career.interview.assistant.model.ConversationMessage;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.payload.ChatLikeRequest;
import com.career.interview.assistant.payload.ChatLikeResponse;
import com.career.interview.assistant.repository.ChatLikeRepository;
import com.career.interview.assistant.repository.MessageRepository;
import com.career.interview.assistant.security.AuthUtility;
import com.career.interview.assistant.service.ChatLikeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatLikeServiceImp implements ChatLikeService {

    private final AuthUtility authUtility;
    private final MessageRepository messageRepository;
    private final ChatLikeRepository chatLikeRepository;

    @Override
    @Transactional(propagation = Propagation.REQUIRED)
    public ChatLikeResponse createLike(String messageId, ChatLikeRequest chatLikeRequest) {

        User user = authUtility.getCurrentUser();

        ConversationMessage message = messageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Message","messageId",messageId));

        ChatLike existLike = chatLikeRepository.
                findByConversationMessageIdAndUserId(message.getId(),user.getId());

        log.debug("Chat like data: {}",existLike);

        ChatLike chatLike = new ChatLike();

        if(existLike != null) {

            if(chatLikeRequest.getLiked()){

                log.debug("Like has been added second time!!");
                existLike.setMessage("Like has been added.");
                existLike.setLiked(chatLikeRequest.getLiked());
                existLike.setUser(user);
                ChatLike savedLike = chatLikeRepository.save(existLike);

                ChatLikeResponse chatLikeResponse = new ChatLikeResponse();
                chatLikeResponse.setId(savedLike.getId());
                chatLikeResponse.setCreateOrRemoveTime(savedLike.getUpdatedAt());
                chatLikeResponse.setMessage(savedLike.getMessage());
                return chatLikeResponse;
            }
            else{

                log.debug("Like has been removed a time!!");
                existLike.setMessage("Like has been removed.");
                existLike.setLiked(chatLikeRequest.getLiked());
                existLike.setUser(user);
                ChatLike savedLike = chatLikeRepository.save(existLike);

                ChatLikeResponse chatLikeResponse = new ChatLikeResponse();
                chatLikeResponse.setId(savedLike.getId());
                chatLikeResponse.setCreateOrRemoveTime(savedLike.getCreatedAt());
                chatLikeResponse.setMessage(savedLike.getMessage());
                return chatLikeResponse;
            }
        }
        else{

            log.debug("Like has been added First time!!");
            chatLike.setUser(user);
            chatLike.setConversationMessage(message);
            chatLike.setMessage("Like has been added.");
            chatLike.setLiked(chatLikeRequest.getLiked());
            ChatLike savedLike = chatLikeRepository.save(chatLike);

            ChatLikeResponse chatLikeResponse = new ChatLikeResponse();
            chatLikeResponse.setId(savedLike.getId());
            chatLikeResponse.setCreateOrRemoveTime(savedLike.getCreatedAt());
            chatLikeResponse.setMessage(savedLike.getMessage());
            return chatLikeResponse;
        }
    }

    @Override
    public ChatLikeResponse updateChatLikeById(Long likeId,ChatLikeRequest chatLikeRequest) {

        User user = authUtility.getCurrentUser();

        ChatLike chatLike = chatLikeRepository.findById(likeId)
                .orElseThrow(() -> new ResourceNotFoundException("Like","likeId",likeId));
        return null;
    }
}