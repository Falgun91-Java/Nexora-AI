package com.career.interview.assistant.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@Entity
public class ConversationSummary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false,unique = true)
    private String conversationId;

    @Column(length = 1000, nullable = false)
    private String summary;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}