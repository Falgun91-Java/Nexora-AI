package com.career.interview.assistant.model;

import com.career.interview.assistant.enums.MessageRole;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
public class ConversationMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conversation_id", nullable = false)
    private Conversation conversation;

    @Enumerated(EnumType.STRING)
    private MessageRole role;

    @Column(length = 5000, columnDefinition = "TEXT", nullable = false)
    private String content;

    @CreationTimestamp
    @Column(nullable = false,updatable = false)
    private Instant createdAt;

    @OneToMany(mappedBy = "conversationMessage",cascade = {CascadeType.PERSIST,CascadeType.MERGE})
    private List<ChatLike> chatLikes = new ArrayList<>();
}