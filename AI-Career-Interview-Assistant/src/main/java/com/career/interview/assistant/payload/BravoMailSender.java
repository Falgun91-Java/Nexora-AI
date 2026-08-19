package com.career.interview.assistant.payload;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Builder
@AllArgsConstructor
@NoArgsConstructor
@Data
public class BravoMailSender {

    private Sender sender;
    private List<Recipient> to;
    private String subject;
    private String htmlContent;
}