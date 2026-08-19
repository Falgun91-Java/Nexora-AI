package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.RegisterRequest;
import com.career.interview.assistant.payload.RegisterResponse;
import com.career.interview.assistant.payload.UserProfileDTO;

import java.util.List;

public interface AuthService {

    RegisterResponse signUp(RegisterRequest request);
    UserProfileDTO getUserProfile();
    List<ConversationDTO> getConversationByUser();
}