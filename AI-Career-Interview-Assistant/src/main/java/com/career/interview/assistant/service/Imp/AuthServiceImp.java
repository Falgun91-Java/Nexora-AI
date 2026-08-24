package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.APIException;
import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.model.Conversation;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.payload.*;
import com.career.interview.assistant.repository.ConversationRepository;
import com.career.interview.assistant.repository.UserRepository;
import com.career.interview.assistant.security.AuthUtility;
import com.career.interview.assistant.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.net.MalformedURLException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Slf4j
@Service
public class AuthServiceImp implements AuthService {

    private final String secureURI;
    private final ConversationRepository conversationRepository;
    private final AuthUtility authUtility;
    private final UserRepository userRepository;
    private final ModelMapper modelMapper;
    private final PasswordEncoder passwordEncoder;

    public AuthServiceImp(@Value("${secure.uri:default}") String secureURI, ConversationRepository conversationRepository, AuthUtility authUtility, UserRepository userRepository, ModelMapper modelMapper, PasswordEncoder passwordEncoder) {
        this.secureURI = secureURI;
        this.conversationRepository = conversationRepository;
        this.authUtility = authUtility;
        this.userRepository = userRepository;
        this.modelMapper = modelMapper;
        this.passwordEncoder = passwordEncoder;
    }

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
        String imagePath = user.getImage().replace("\\","/");

        UserProfileDTO userProfileDTO = new UserProfileDTO();
        userProfileDTO.setImageUri(secureURI + imagePath);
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
                    conversationDTO.setFeature_type(con.getFeature_type());
                    return conversationDTO;}).toList();
        return conversationList;
    }

    @Override
    @CacheEvict(value = "USER_PROFILE",key = "T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public UserImageResponse uploadProfileImage(MultipartFile document, String profilePath) throws IOException {

        String originalFileName = document.getOriginalFilename();

        long fileSize = document.getSize();
        long maxFileSize = 2 * 1024 * 1024;

        if(document.isEmpty()){

            throw new APIException("Document is empty!");
        }
        String extension = originalFileName.substring(originalFileName.lastIndexOf("."));

        log.debug("extension:{}",extension);

        if(!extension.endsWith(".jpg") && !extension.endsWith(".png")){

            throw new APIException("Unsupported file type. Please upload a JPG or PNG file!");
        }
        if(fileSize > maxFileSize){

            throw new APIException("File size exceeds the 2 MB limit. Please upload a smaller file!");
        }
        File directory = new File(profilePath);

        if(!(directory.exists())){

            boolean success = directory.mkdirs();

            if(!success){
                throw new APIException("Directory could not be created!");
            }
        }
        Path fullPath = directory.toPath().toAbsolutePath().resolve(originalFileName);
        Files.copy(document.getInputStream(),fullPath, StandardCopyOption.REPLACE_EXISTING);

        String fullStrPath = directory.getPath() + "/" +originalFileName;
        User user = authUtility.getCurrentUser();
        user.setImage(fullStrPath);

        User savedUserImage = userRepository.save(user);
        UserImageResponse userImageResponse = new UserImageResponse();
        userImageResponse.setId(savedUserImage.getId());
        userImageResponse.setImage(savedUserImage.getImage());
        userImageResponse.setLastUploadedTime(LocalTime.now());
        return userImageResponse;
    }

    @Override
    public Resource getProfileImage() throws IOException {

        User user = authUtility.getCurrentUser();
        Path path = Path.of(user.getImage());

        Resource resource = new UrlResource(path.toUri());

        if(!resource.exists() || !resource.isReadable()){

            throw new ResourceNotFoundException("Resource not found!");
        }
        return resource;
    }
}