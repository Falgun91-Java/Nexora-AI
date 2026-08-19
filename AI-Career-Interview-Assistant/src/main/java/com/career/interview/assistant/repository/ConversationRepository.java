package com.career.interview.assistant.repository;

import com.career.interview.assistant.model.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation,String> {

    List<Conversation> findAllByUserId(Long userId);
}