package com.career.interview.assistant.repository;

import com.career.interview.assistant.model.ChatLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ChatLikeRepository extends JpaRepository<ChatLike,Long> {

    ChatLike findByConversationMessageId(String messageId);

    ChatLike findByConversationMessageIdAndUserId(String messageId, Long userId);
}