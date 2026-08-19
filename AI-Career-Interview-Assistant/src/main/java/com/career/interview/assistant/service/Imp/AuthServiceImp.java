package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.APIException;
import com.career.interview.assistant.model.Conversation;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.RegisterRequest;
import com.career.interview.assistant.payload.RegisterResponse;
import com.career.interview.assistant.payload.UserProfileDTO;
import com.career.interview.assistant.repository.ConversationRepository;
import com.career.interview.assistant.repository.UserRepository;
import com.career.interview.assistant.security.AuthUtility;
import com.career.interview.assistant.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImp implements AuthService {

    private final ConversationRepository conversationRepository;
    private final AuthUtility authUtility;
    private final UserRepository userRepository;
    private final ModelMapper modelMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    @CacheEvict(value = "USER_PROFILE",key = "T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public RegisterResponse signUp(RegisterRequest request) {

        if(userRepository.existsByEmail(request.getEmail())){
            log.debug("Email already exists!!");
            throw new APIException("Email already taken by other account!");
        }
        User user = modelMapper.map(request,User.class);
        String encodedPassword = passwordEncoder.encode(user.getPassword());
        user.setPassword(encodedPassword);
        User savedUser = userRepository.save(user);
        RegisterResponse response = modelMapper.map(savedUser,RegisterResponse.class);
        return response;
    }

    @Override
    @Cacheable(value = "USER_PROFILE",key = "T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public UserProfileDTO getUserProfile() {

        User user = authUtility.getCurrentUser();
        UserProfileDTO userProfileDTO = new UserProfileDTO();
        userProfileDTO.setEmail(user.getEmail());
        userProfileDTO.setUsername(user.getUserName());
        return userProfileDTO;
    }

    @Override
    public List<ConversationDTO> getConversationByUser() {

        User user = authUtility.getCurrentUser();

        List<Conversation> conversation = conversationRepository.findAllByUserId(user.getId());
        List<ConversationDTO> conversationList = conversation.stream()
                .map(con -> {

                    ConversationDTO conversationDTO = new ConversationDTO();
                    conversationDTO.setId(con.getId());
                    return conversationDTO;}).toList();
        return conversationList;
    }
}