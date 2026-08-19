package com.career.interview.assistant.controller;

import com.career.interview.assistant.payload.TranscriptResponse;
import com.career.interview.assistant.service.VoiceTranscriptService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class VoiceTranscriptController {

    private final VoiceTranscriptService voiceTranscriptService;

    @PostMapping(value = "/transcribe",consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<TranscriptResponse> transcribeSpeech(@RequestPart MultipartFile audioFile) throws IOException {

        TranscriptResponse transcriptResponse = voiceTranscriptService.transcribeVoice(audioFile);
        return ResponseEntity.ok(transcriptResponse);
    }
}