package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.TranscriptResponse;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

public interface VoiceTranscriptService {
    TranscriptResponse transcribeVoice(MultipartFile audioFile) throws IOException;
}