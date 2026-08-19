package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.payload.TranscriptResponse;
import com.career.interview.assistant.service.VoiceTranscriptService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.content.Media;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.InputStreamResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Slf4j
@Service
public class VoiceTranscriptImp implements VoiceTranscriptService {

    private final ChatClient chatClient;

    public VoiceTranscriptImp(@Qualifier("transcriptClient") ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    @Override
    public TranscriptResponse transcribeVoice(MultipartFile audioFile) throws IOException {

        InputStreamResource audioResource = new InputStreamResource(audioFile.getInputStream());

        String contentType = audioFile.getContentType() != null ? audioFile.getContentType() : "audio/mp3";
        Media audioMedia = new Media(MimeTypeUtils.parseMimeType(contentType), audioResource);

        UserMessage userMessage = UserMessage.builder().
                text("Transcribe only the clearly spoken words from this audio. Ignore background noise.")
                .media(audioMedia).build();

        return chatClient.prompt()
                .messages(userMessage)
                .options(GoogleGenAiChatOptions.builder()
                        .model("gemini-3.5-flash")
                        .temperature(0.1))
                .call()
                .entity(TranscriptResponse.class);
    }
}
