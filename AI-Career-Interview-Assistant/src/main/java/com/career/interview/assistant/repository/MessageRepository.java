package com.career.interview.assistant.repository;

import com.career.interview.assistant.model.ConversationMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MessageRepository extends JpaRepository<ConversationMessage,String> {

    List<ConversationMessage> findAllByConversationId(String conversationId);
}