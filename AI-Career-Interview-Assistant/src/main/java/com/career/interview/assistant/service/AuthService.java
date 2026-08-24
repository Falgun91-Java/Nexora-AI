package com.career.interview.assistant.service;

import com.career.interview.assistant.payload.*;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.util.List;

public interface AuthService {

    RegisterResponse signUp(RegisterRequest request);
    UserProfileDTO getUserProfile() throws IOException;
    List<ConversationDTO> getConversationByUser();
    UserImageResponse uploadProfileImage(MultipartFile multipartFile, String profilePath) throws IOException;
    Resource getProfileImage() throws IOException;
}