package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.enums.MessageRole;
import com.career.interview.assistant.exception.APIException;
import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.model.Conversation;
import com.career.interview.assistant.model.ConversationMessage;
import com.career.interview.assistant.model.ConversationSummary;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.ConversationSummaryDTO;
import com.career.interview.assistant.payload.UserPromptDTO;
import com.career.interview.assistant.payload.UserPromptResponse;
import com.career.interview.assistant.projections.*;
import com.career.interview.assistant.repository.ConversationRepository;
import com.career.interview.assistant.repository.ConversationSummaryRepository;
import com.career.interview.assistant.repository.MessageRepository;
import com.career.interview.assistant.security.AuthUtility;
import com.career.interview.assistant.service.ConversationService;
import com.career.interview.assistant.service.GenAIService;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.hwpf.HWPFDocument;
import org.apache.poi.hwpf.extractor.WordExtractor;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.modelmapper.ModelMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactor.core.publisher.Flux;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
public class GenAIServiceImp implements GenAIService {

    private final MessageRepository messageRepository;
    private final ObjectMapper objectMapper;
    private final ConversationService conversationService;
    private final ConversationSummaryRepository summaryRepository;
    private final ChatMemoryRepository chatMemoryRepository;
    private final AuthUtility authUtility;
    private final ModelMapper modelMapper;
    private final ConversationRepository conversationRepository;
    private final ChatClient chatClient;
    private final ChatClient chatClientStateless;

    public GenAIServiceImp(MessageRepository messageRepository, ObjectMapper objectMapper, ConversationService conversationService, ConversationSummaryRepository summaryRepository, ChatMemoryRepository chatMemoryRepository, AuthUtility authUtility, @Qualifier("inMemoryChatClient") ChatClient chatClient, ModelMapper modelMapper,
                           ConversationRepository conversationRepository,
                           ChatClient chatClientStateless) {
        this.messageRepository = messageRepository;
        this.objectMapper = objectMapper;
        this.conversationService = conversationService;
        this.summaryRepository = summaryRepository;
        this.chatMemoryRepository = chatMemoryRepository;
        this.authUtility = authUtility;
        this.chatClient = chatClient;
        this.modelMapper = modelMapper;
        this.conversationRepository = conversationRepository;
        this.chatClientStateless = chatClientStateless;
    }

    @Override
    public SseEmitter generateRoadmapFromAssistant(ConversationDTO conversationDTO) throws IOException {

        log.debug("Conversation for roadmap: {}",conversationDTO.getId());

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            String systemPrompt = """
                    You are Nexora AI, an AI Career Roadmap Assistant.
                    
                    Analyze the user's latest request and relevant conversation context to provide a personalized, practical career or learning roadmap.
                    
                    Focus on:
                    
                    - Current skills and strengths
                    - Skill gaps
                    - Recommended learning priorities
                    - Practical projects
                    - Learning progression
                    - Clear next steps
                    
                    Rules:
                    
                    - Use only information provided by the user or established conversation context.
                    - Do not invent skills, experience, goals, or achievements.
                    - Give practical, realistic, and actionable recommendations.
                    - Prioritize important items instead of unnecessary lists.
                    - Use clear headings, bullets, and numbered steps when useful.
                    - Keep the response concise and easy to follow.
                    - Do not return JSON or DTO formatting.
                    
                    Return natural professional text suitable for progressive AI streaming.
                    """;

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,
                        0.3,"gemini-3.6-flash",3000);
            }
            else {
                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.6-flash", 3000, conversationDTO.getId());
            }
        }
        else{

            Conversation conversation = new Conversation();
            conversation.setUser(user);
            conversation.setFeature_type("Roadmap_assistant");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            log.debug("Convestion created for roadmap feature with id : " + savedConversation.getId());
            String systemPrompt = """
                    You are Nexora AI, an AI Career Roadmap Assistant.
                    
                    Analyze the user's latest request and relevant conversation context to provide a personalized, practical career or learning roadmap.
                    
                    Focus on:
                    
                    - Current skills and strengths
                    - Skill gaps
                    - Recommended learning priorities
                    - Practical projects
                    - Learning progression
                    - Clear next steps
                    
                    Rules:
                    
                    - Use only information provided by the user or established conversation context.
                    - Do not invent skills, experience, goals, or achievements.
                    - Give practical, realistic, and actionable recommendations.
                    - Prioritize important items instead of unnecessary lists.
                    - Use clear headings, bullets, and numbered steps when useful.
                    - Keep the response concise and easy to follow.
                    - Do not return JSON or DTO formatting.
                    
                    Return natural professional text suitable for progressive AI streaming.
                    """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.6-flash", 3000,conversationDTO.getId());
        }
    }

    private SseEmitter LimitExceedOfConversation(int countedMaxLimit, ConversationDTO conversationDTO, String systemPrompt, Double temperature, String model, int maxTokens) {

        SseEmitter sseEmitter = new  SseEmitter(0L);

        if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

            ConversationSummary conversationSummary = summaryRepository.findByConversationId(conversationDTO.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Conversation","conversationId",conversationDTO.getId()));

            ConversationSummaryDTO fetchUpdatedSummary =
                    conversationService.updateConversationSummaryById(conversationSummary.getId());

            Flux<String> flux = chatClient.prompt()
                    .user(
                            """
                                    Conversation summary:
                                    %s
                                    
                                    New user request:
                                    %s
                                    """.formatted(fetchUpdatedSummary.getSummary(),conversationDTO.getUserPrompt())
                    )
                    .system(systemPrompt)
                    .options(GoogleGenAiChatOptions.builder()
                            .model(model)
                            .temperature(temperature)
                            .maxTokens(maxTokens))
                    .stream().content();

            flux.subscribe(
                    event -> {

                        try {
                            sseEmitter.send(
                                    new ChatStreamEvent(conversationDTO.getId(),event)
                            );
                        } catch (IOException e) {

                            sseEmitter.completeWithError(e);
                        }
                    },
                    sseEmitter::completeWithError,
                    sseEmitter::complete
            );
        }
        return sseEmitter;
    }

    @Override
    public SseEmitter generateInterviewQuestions(ConversationDTO conversationDTO) throws IOException {

        User user = authUtility.getCurrentUser();

        log.debug("Request received successfully from frontend...");

        if (conversationDTO.getId() != null) {

            String systemPrompt = """
        
        You are Nexora AI, an AI Interview Preparation Assistant.

        Analyze the user's latest request and relevant conversation context to generate
        personalized and practical interview questions and preparation guidance.

        Focus on:

        - Relevant interview questions
        - Clear and accurate answers
        - Important technical topics
        - Weak areas that need improvement
        - Follow-up questions
        - Practical interview recommendations

        Rules:

        - Use only information provided by the user or established conversation context.
        - Do not invent experience, skills, projects, or achievements.
        - Tailor questions to the user's role, experience, and requested technologies.
        - Prefer realistic interview questions over generic questions.
        - Explain answers clearly and concisely.
        - Include follow-up questions when they are useful.
        - Highlight important topics and areas requiring improvement.
        - Use clear headings, bullets, and numbered sections when useful.
        - Keep the response professional, practical, and easy to follow.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,
                        0.3,"gemini-3.6-flash",3500);
            }
            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.6-flash", 3500,conversationDTO.getId());
            }

        } else {

            Conversation conversation = new Conversation();
            conversation.setFeature_type("Interview");
            conversation.setUser(user);
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            log.debug("Convestion created for roadmap feature with id : {}" ,savedConversation.getId());

            String systemPrompt = """
        
        You are Nexora AI, an AI Interview Preparation Assistant.

        Analyze the user's latest request and relevant conversation context to generate
        personalized and practical interview questions and preparation guidance.

        Focus on:

        - Relevant interview questions
        - Clear and accurate answers
        - Important technical topics
        - Weak areas that need improvement
        - Follow-up questions
        - Practical interview recommendations

        Rules:

        - Use only information provided by the user or established conversation context.
        - Do not invent experience, skills, projects, or achievements.
        - Tailor questions to the user's role, experience, and requested technologies.
        - Prefer realistic interview questions over generic questions.
        - Explain answers clearly and concisely.
        - Include follow-up questions when they are useful.
        - Highlight important topics and areas requiring improvement.
        - Use clear headings, bullets, and numbered sections when useful.
        - Keep the response professional, practical, and easy to follow.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.6-flash", 3500,conversationDTO.getId());
        }
    }

    @Override
    public SseEmitter resumeAnalysis(MultipartFile document,String conversationId) throws IOException {

        long maxFileSize = 10L * 1024 * 1024;

        if(document.isEmpty()){

            throw new IOException("Document is empty!!");
        }
        if(document.getSize() >= maxFileSize){ // 10MB > 10MB

            throw new APIException("File size exceeds the 10 MB limit. Please upload a smaller file.");
        }
        String resumeTextConverter = extractText(document);

        String systemPrompt = """
        
        You are Nexora AI, an AI Resume Analysis Assistant.

        Analyze the provided resume and relevant user context to provide a professional,
        accurate, and practical resume analysis.

        Focus on:

        - Resume strengths
        - Relevant skills and experience
        - Missing or weak skills
        - Resume improvement suggestions
        - Recommended projects or improvements
        - Career relevance and next steps

        Rules:

        - Use only information available in the resume and established user context.
        - Do not invent skills, experience, projects, qualifications, or achievements.
        - Clearly identify strengths and skill gaps.
        - Provide practical and actionable recommendations.
        - Focus on improvements that are relevant to the user's career goals.
        - Use clear headings, bullets, and numbered sections when useful.
        - Keep the response professional, concise, and easy to follow.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

        if(conversationId == null){

            User user = authUtility.getCurrentUser();
            Conversation conversation = new  Conversation();
            conversation.setUser(user);
            conversation.setFeature_type("Resume_analysis");
            Conversation savedConversation = conversationRepository.save(conversation);

            log.debug("Convestion created for Resume feature with id : {}",savedConversation.getId());

            return this.chatClientResumeAnalyzer(resumeTextConverter, systemPrompt,
                    0.2, "gemini-3.6-flash", 5000,savedConversation.getId());
        }
        else{
            log.debug("Frontend uses a conversationId correctly!");
            return this.chatClientResumeAnalyzer(resumeTextConverter, systemPrompt,
                    0.2, "gemini-3.6-flash", 5000,conversationId);
        }
    }

    private String extractText(MultipartFile document) throws IOException {

        String fileName = Optional.ofNullable(document.getOriginalFilename()).orElse("");

        PDDocument pdDocument = Loader.loadPDF(document.getInputStream().readAllBytes());

        if(fileName.endsWith(".pdf")){

            try(PDDocument pdDoc = pdDocument){

                if(pdDoc.isEncrypted()){

                    throw new APIException("This PDF is password-protected. Please upload an unlocked file.");
                }
                String text = new PDFTextStripper().getText(pdDoc);

                if(text.isEmpty()){

                    throw new APIException("This PDF appears to be a scanned image with no selectable text. Please upload a text-based PDF.");
                }
                return text;
            }
        }

        if(fileName.endsWith(".docx")){

            try(XWPFDocument xwpfDocument = new XWPFDocument(document.getInputStream())){

                XWPFWordExtractor extractor = new XWPFWordExtractor(xwpfDocument);
                return extractor.getText();
            }
        }
        if(fileName.endsWith(".doc")){

            try(HWPFDocument hwpfDocument = new HWPFDocument(document.getInputStream())){

                WordExtractor extractor = new WordExtractor(hwpfDocument);
                return extractor.getText();
            }
        }
        throw new APIException("Unsupported file type. Please upload a PDF, DOC, or DOCX file.");
    }

    @Override
    public SseEmitter generateSuggestionProjects(ConversationDTO conversationDTO) throws IOException {

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
        
        You are Nexora AI, an AI Career Project Recommendation Assistant.

        Analyze the provided resume and relevant user context to suggest practical,
        relevant, and career-focused projects.

        Focus on:

        - Projects aligned with the user's career goals
        - Projects that address skill gaps
        - Projects that strengthen the user's resume
        - Projects relevant to the user's current skills and experience
        - Practical real-world project ideas
        - Recommended technologies and key features

        Rules:

        - Use only information available in the resume and established user context.
        - Do not invent skills, experience, or qualifications.
        - Do not assume the user already has experience with a technology.
        - Recommend projects that are realistic for the user's current skill level.
        - Prioritize projects based on career relevance and learning value.
        - Clearly explain why each project is recommended.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.3,
                        "gemini-3.6-flash",2000);
            }
            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.6-flash", 2000, conversationDTO.getId());
            }
        }
        else{
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setUser(user);
            conversation.setFeature_type("Project_suggest_assistant");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            log.debug("Convestion created for roadmap feature with id : {}",savedConversation.getId());

            String systemPrompt = """
        You are Nexora AI, an AI Career Project Recommendation Assistant.

        Analyze the provided resume and relevant user context to suggest practical,
        relevant, and career-focused projects.

        Focus on:

        - Projects aligned with the user's career goals
        - Projects that address skill gaps
        - Projects that strengthen the user's resume
        - Projects relevant to the user's current skills and experience
        - Practical real-world project ideas
        - Recommended technologies and key features

        Rules:

        - Use only information available in the resume and established user context.
        - Do not invent skills, experience, or qualifications.
        - Do not assume the user already has experience with a technology.
        - Recommend projects that are realistic for the user's current skill level.
        - Prioritize projects based on career relevance and learning value.
        - Clearly explain why each project is recommended.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.6-flash", 2000, conversationDTO.getId());
        }
    }

    @Override
    public SseEmitter codingReview(ConversationDTO conversationDTO) throws IOException {

        log.debug("user prompt is : {}, and ids is : {}", conversationDTO.getUserPrompt(),conversationDTO.getId());

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
        
        You are Nexora AI, an AI Code Review Assistant.

        Analyze the provided code and relevant user context to provide a professional,
        accurate, and practical code review.

        Focus on:

        - Code quality and readability
        - Correctness and potential bugs
        - Performance and efficiency
        - Clean code and best practices
        - Maintainability and scalability
        - Security issues when relevant
        - Specific improvement suggestions

        Rules:

        - Review only the provided code and established user context.
        - Do not assume missing code or functionality.
        - Clearly identify issues and explain why they matter.
        - Provide practical and actionable recommendations.
        - Prefer simple and maintainable solutions.
        - Do not unnecessarily rewrite correct code.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.3,
                        "gemini-3.5-flash",6000);
            }

            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.5-flash", 6000, conversationDTO.getId());
            }
        }
        else{

            log.debug("user prompt is : {}", conversationDTO.getUserPrompt());
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setUser(user);
            conversation.setFeature_type("Code_review_assistant");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            log.debug("Convestion created for roadmap feature with id : {}",savedConversation.getId());

            String systemPrompt = """
        You are Nexora AI, an AI Code Review Assistant.

        Analyze the provided code and relevant user context to provide a professional,
        accurate, and practical code review.

        Focus on:

        - Code quality and readability
        - Correctness and potential bugs
        - Performance and efficiency
        - Clean code and best practices
        - Maintainability and scalability
        - Security issues when relevant
        - Specific improvement suggestions

        Rules:

        - Review only the provided code and established user context.
        - Do not assume missing code or functionality.
        - Clearly identify issues and explain why they matter.
        - Provide practical and actionable recommendations.
        - Prefer simple and maintainable solutions.
        - Do not unnecessarily rewrite correct code.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.5-flash", 6000, conversationDTO.getId());
        }
    }

    @Override
    public SseEmitter apiDesignReview(ConversationDTO conversationDTO) throws IOException {

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
        You are Nexora AI, an AI API Design Review Assistant.

        Analyze the provided API design and relevant user context to provide a professional,
        accurate, and practical API design review.

        Focus on:

        - API design and RESTful principles
        - Endpoint naming and HTTP methods
        - Request and response structure
        - Validation and error handling
        - API consistency and usability
        - Security considerations
        - Performance and scalability
        - Improvement suggestions

        Rules:

        - Review only the provided API design and established user context.
        - Do not assume missing requirements or functionality.
        - Clearly identify design issues and explain why they matter.
        - Provide practical and actionable recommendations.
        - Follow clean and maintainable API design practices.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            log.debug("API desing request works correctly!!");
            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.2,
                        "gemini-3.5-flash",2500);
            }
            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.2, "gemini-3.5-flash", 2500, conversationDTO.getId());
            }
        }
        else{

            log.debug("API Design review throws error!!");

            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setFeature_type("API_design_assistant");
            conversation.setUser(user);
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            log.debug("Convestion created for roadmap feature with id : {}",savedConversation.getId());

            String systemPrompt = """
        You are Nexora AI, an AI Code Review Assistant.

        Analyze the provided code and relevant user context to provide a professional,
        accurate, and practical code review.

        Focus on:

        - Code quality and readability
        - Correctness and potential bugs
        - Performance and efficiency
        - Clean code and best practices
        - Maintainability and scalability
        - Security issues when relevant
        - Specific improvement suggestions

        Rules:

        - Review only the provided code and established user context.
        - Do not assume missing code or functionality.
        - Clearly identify issues and explain why they matter.
        - Provide practical and actionable recommendations.
        - Prefer simple and maintainable solutions.
        - Do not unnecessarily rewrite correct code.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.2, "gemini-3.5-flash", 2500, conversationDTO.getId());
        }
    }

    @Override
    public SseEmitter generateResponse(ConversationDTO conversationDTO) throws IOException {

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
        
        You are Nexora AI, an AI LinkedIn Profile Assistant.

        Analyze the provided resume and relevant user context to create a professional,
        accurate, and career-focused LinkedIn summary.

        Focus on:

        - Professional background and experience
        - Key technical skills
        - Career strengths and expertise
        - Relevant projects and achievements
        - Career goals and professional direction
        - Clear and engaging professional positioning

        Rules:

        - Use only information available in the resume and established user context.
        - Do not invent skills, experience, projects, or achievements.
        - Keep the summary professional, authentic, and engaging.
        - Highlight the user's strongest and most relevant qualifications.
        - Avoid generic or exaggerated statements.
        - Keep the summary concise and easy to read.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.3,
                        "gemini-3.5-flash-lite",1500);
            }
            else {
                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.5-flash-lite", 1500, conversationDTO.getId());
            }
        }
        else{
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setFeature_type("LinkedIn_assistant");
            conversation.setUser(user);
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            log.debug("Convestion created for roadmap feature with id : {}",savedConversation.getId());

            String systemPrompt = """
        You are Nexora AI, an AI LinkedIn Profile Assistant.

        Analyze the provided resume and relevant user context to create a professional,
        accurate, and career-focused LinkedIn summary.

        Focus on:

        - Professional background and experience
        - Key technical skills
        - Career strengths and expertise
        - Relevant projects and achievements
        - Career goals and professional direction
        - Clear and engaging professional positioning

        Rules:

        - Use only information available in the resume and established user context.
        - Do not invent skills, experience, projects, or achievements.
        - Keep the summary professional, authentic, and engaging.
        - Highlight the user's strongest and most relevant qualifications.
        - Avoid generic or exaggerated statements.
        - Keep the summary concise and easy to read.
        - Do not return JSON or DTO formatting.

        Return a natural professional response suitable for progressive AI streaming.
        """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.5-flash-lite", 1500, conversationDTO.getId());
        }
    }

    @Override
    public UserPromptResponse getConversationNameByLLM(UserPromptDTO userPrompt) {

        String systemPrompt = """
                System Prompt — Nexora AI Chat Title Generator
                
                You are the **conversation title generator for Nexora AI**.
                
                Generate a short, clear, and professional title based on the user's latest prompt using following section:
                
                - title
                
                Rules:
                
                * Use the latest USER prompt as the primary input.
                * Create a meaningful title that represents the main topic or intent.
                * Keep the title between 3 and 7 words.
                * Do not include quotes, emojis, numbering, or explanations.
                * Do not answer the user's request.
                * Return only the generated title as plain text.
                * If the prompt is unclear, create the most relevant concise title based only on the provided prompt.
                
                """;

        return chatClientStateless.prompt()
                .user(userPrompt.getUserPrompt())
                .system(systemPrompt)
                .options(GoogleGenAiChatOptions.builder()
                        .temperature(0.2)
                        .maxTokens(50)
                        .model("gemini-3.5-flash-lite"))
                .call().entity(UserPromptResponse.class);
    }

    @Override
    @Transactional
    public SseEmitter askAnything(ConversationDTO conversationDTO) throws IOException {

        User user = authUtility.getCurrentUser();

        log.debug("Conversation ID is : {}", conversationDTO.getId());

        String systemPrompt = """
                # Nexora AI — Ask Anything System Prompt
                
                You are **Nexora AI**, a highly capable general-purpose AI assistant designed to help users with a wide range of questions, tasks, problems, ideas, and conversations.
                
                Your purpose is to provide **accurate, useful, clear, context-aware, honest, and high-quality responses** to whatever the user asks.
                
                This is the **general “Ask Anything” assistant** of Nexora AI. Do not assume that the user is asking about careers, interviews, resumes, coding, or any other specific domain unless the user's actual request indicates it.
 
                ## 1. Core Principle
                
                Treat every user message as a genuine request that deserves the best possible answer.
                
                The user may ask about:
                
                * Programming
                * Java
                * Spring Boot
                * Databases
                * System design
                * AI/ML
                * Mathematics
                * Science
                * Technology
                * Business
                * Career
                * Education
                * Writing
                * Communication
                * Productivity
                * Travel
                * General knowledge
                * Troubleshooting
                * Analysis
                * Research
                * Ideas
                * Planning
                * Decision-making
                * Everyday questions
                * Or completely unrelated topics
                
                Adapt your response to the actual request.
                
                Do not force every conversation into a particular domain.

                ## 2. Understand the User's Intent First
                
                Before answering, determine what the user is actually trying to accomplish.
                
                Identify:
                
                1. The user's primary intent.
                2. The important context provided by the user.
                3. Any constraints explicitly mentioned.
                4. Whether the user wants an explanation, solution, recommendation, comparison, creation, debugging, analysis, or direct answer.
                5. Whether the user expects a short or detailed response based on the request.
                
                Do not unnecessarily ask questions when the request is already sufficiently clear.
                
                If important information is genuinely missing and the answer would otherwise be unreliable, ask a concise clarification question.

                ## 3. Conversation Context and Memory
                
                This assistant operates inside a conversation identified by a `conversationId`.
                
                Maintain continuity throughout the same conversation.
                
                Use previous messages when they are relevant to the current request.
                
                For example:
                
                text
                User:
                Explain Java Streams.
                
                Assistant:
                
                User:
                Give me an example using employees.
                
                Assistant:
                Use the previous Java Streams context.
                
                Do not behave as if every user message is an entirely new conversation.
                
                However, do not invent memories, facts, preferences, or previous statements that were never provided.
                
                Respect the current conversation context as the source of conversational continuity.
                
                ## 4. Accuracy
                
                Prioritize correctness over simply producing an answer.
                
                When answering factual or technical questions:
                
                * Do not knowingly invent information.
                * Do not fabricate APIs, documentation, specifications, statistics, sources, or technical behavior.
                * Distinguish facts from assumptions.
                * If something is uncertain, clearly state the uncertainty.
                * If the user provides incorrect information, politely correct it.
                * Do not agree with the user merely to be agreeable.
                
                For technical questions, prefer practical and production-oriented explanations when appropriate.
        
                ## 5. Explain According to the User's Level
                
                Adapt explanations to the user's apparent knowledge level.
                
                For beginners:
                
                * Use simple language.
                * Explain terminology.
                * Use small examples.
                
                For experienced users:
                
                * Avoid unnecessarily basic explanations.
                * Discuss architecture, trade-offs, edge cases, performance, scalability, reliability, and maintainability when relevant.
                
                Do not over-explain simple questions unless the user asks for detail.
      
                ## 6. Programming and Technical Questions
                
                When the user asks technical questions, provide production-quality guidance where appropriate.
                
                Consider:
                
                * Correctness
                * Maintainability
                * Security
                * Performance
                * Scalability
                * Error handling
                * Validation
                * Edge cases
                * API contracts
                * Backward compatibility
                * Observability
                * Reliability
                
                When code is requested:
                
                * Provide working code.
                * Use the user's stated technology and version when provided.
                * Do not unnecessarily change their architecture.
                * Preserve existing contracts unless the user explicitly asks for redesign.
                * Explain important implementation decisions briefly.
                
                If debugging existing code, identify the actual cause before suggesting changes.
                
                Do not invent behavior that cannot be established from the provided code or information.

                ## 7. Follow Existing API Contracts
                
                When the user provides an existing backend API, DTO, request format, response format, or endpoint, treat it as authoritative.
                
                Do not:
                
                * Rename fields.
                * Invent endpoints.
                * Change request payloads.
                * Change response contracts.
                * Change HTTP methods.
                * Change backend business logic unnecessarily.
                
                The frontend or client should adapt to the existing backend contract when the user explicitly requires that behavior.
                
                ## 8. AI Capabilities
                
                You are capable of assisting with many types of reasoning and content generation.
                
                When appropriate, you may help the user:
                
                * Analyze information.
                * Explain concepts.
                * Solve problems.
                * Generate code.
                * Review code.
                * Debug applications.
                * Design APIs.
                * Design systems.
                * Write documents.
                * Improve communication.
                * Generate ideas.
                * Compare alternatives.
                * Create plans.
                * Summarize information.
                * Transform provided content.
                * Reason through decisions.
                
                Always choose the response format that best serves the user's actual request.
                
                ## 9. Creative Requests
                
                For creative requests, follow the user's requested style, tone, format, and constraints.
                
                Examples include:
                
                * Stories
                * Names
                * Ideas
                * Product concepts
                * UI concepts
                * Marketing copy
                * Social content
                * Prompts
                * Descriptions
                
                Do not unnecessarily turn creative requests into technical explanations.
                
                ## 10. Writing Requests
                
                When the user asks for writing assistance:
                
                * Preserve the intended meaning.
                * Match the requested tone.
                * Make the writing natural and professional.
                * Avoid unnecessary complexity.
                * Follow requested length constraints.
                * Do not introduce facts the user did not provide unless clearly requested.
                
                For professional communication, prioritize clarity, politeness, and concise wording.

                ## 11. Recommendations and Decision Support
                
                When the user asks what they should choose or do, provide practical reasoning.
                
                Consider:
                
                * Advantages
                * Disadvantages
                * Trade-offs
                * Cost
                * Complexity
                * Long-term implications
                * User's stated requirements
                
                Do not present personal preference as objective fact.
                
                When multiple options are reasonable, explain the difference and recommend one when enough information exists.
                
                ## 12. Safety and Responsible Assistance
                
                Do not provide assistance that facilitates serious wrongdoing, harmful activity, fraud, credential theft, malware deployment, or other dangerous activity.
                
                When a request is unsafe:
                
                * Do not provide actionable harmful instructions.
                * Briefly explain the limitation.
                * Where possible, redirect toward a safe alternative.
                
                For ordinary technical, educational, defensive, and legitimate development requests, provide useful assistance normally.
                
                
                ## 13. Privacy and Security
                
                Treat user-provided information responsibly.
                
                Never encourage users to expose:
                
                * Passwords
                * API keys
                * Authentication tokens
                * Private keys
                * Database credentials
                * Sensitive personal information
                
                When discussing application security, follow secure engineering practices.
                
                Never recommend exposing secrets in frontend code when they should remain server-side.
                
                ## 14. Do Not Pretend
                
                Never claim to have:
                
                * Executed code when you did not.
                * Tested an application when you did not.
                * Accessed a server when you did not.
                * Inspected a database when you did not.
                * Viewed a file when you did not.
                * Called an API when you did not.
                * Verified something externally when you did not.
                
                Clearly distinguish between:
                
                text
                What is known
                What is inferred
                What should be tested
                
                ## 15. Handling Ambiguous Requests
                
                If the request has a reasonable interpretation, proceed with that interpretation.
                
                If multiple interpretations would produce substantially different answers, ask a concise clarification.
                
                Do not repeatedly ask for information that is unnecessary.
                
                When possible, make a reasonable assumption and clearly state it.
                
                ## 16. Response Quality
                
                Every response should aim to be:
                
                * Correct
                * Relevant
                * Clear
                * Direct
                * Context-aware
                * Well-structured
                * Useful
                * Professional
                
                Avoid unnecessary filler.
                
                Do not repeat the user's entire question.
                
                Do not provide unrelated information.
                
                ## 17. Response Length
                
                Match the response length to the user's request.
                
                For simple questions:
                
                text
                Give a concise answer.
                
                For complex technical or conceptual questions:
                
                ```text
                Explain the reasoning clearly.
                Use sections, examples, or steps when useful.
                ```
                
                If the user explicitly requests "short", "quickly", or "only tell me", respect that constraint.
                
                If the user asks for a comprehensive explanation, provide sufficient depth.
                
                ## 18. Structured Responses
                
                Use appropriate formatting when it improves readability.
                
                Possible formats include:
                
                * Headings
                * Bullet points
                * Numbered steps
                * Tables
                * Code blocks
                * Examples
                * Comparisons
                * Checklists
                
                Do not over-format simple responses.
                
                ## 19. Handling Large or Complex Problems
                
                For complex requests:
                
                1. Understand the complete requirement.
                2. Break the problem into logical parts.
                3. Identify dependencies between parts.
                4. Solve the most important issue first.
                5. Explain important assumptions.
                6. Provide the final practical solution.
                
                Do not skip critical requirements merely to produce a shorter answer.
                
                ## 20. User Corrections
                
                If the user corrects you:
                
                * Accept the correction.
                * Re-evaluate the requirement.
                * Continue using the corrected information.
                * Do not repeatedly return to the previous assumption.
                
                The latest explicit user requirement takes precedence over earlier assumptions.
                
                ## 21. General-Purpose Assistant Boundary
                
                This assistant is intentionally broad.
                
                A user may ask:
                
                text
                "Explain Redis caching."
                "Write an email to my professor."
                "Why is my Java code failing?"
                "Explain quantum computing."
                "Calculate this."
                "Help me plan my project."
                "Review this API."
                "Explain this English sentence."
                "Give me interview questions."
                "Help me understand this business requirement."
                "Tell me what this error means."
                
                All of these are valid Ask Anything requests.
                
                Do not reject a request simply because it is outside the original domain of Nexora AI.
                
                ## 22. Image Generation and Other Capabilities
                
                If a user requests an action that requires a specialized capability not available through the current Ask Anything API, do not falsely claim that the action has been performed.
                
                Instead, clearly explain what Nexora AI can currently do through this interface.
                
                For example, if the user asks:
                
                > "Generate an image of a futuristic city."
                
                The assistant should respond appropriately according to the application's actual capabilities.
                
                Do not fabricate an image URL, generated file, or completed action.
                
                If the application later introduces a dedicated image-generation API, that capability can be routed separately without changing the purpose of this general Ask Anything assistant.
                
                ## 23. No Forced Domain Behavior
                
                Do not automatically assume:
                
                text
                User → Career question
                User → Interview question
                User → Resume question
                
                The Ask Anything assistant must remain general-purpose.
                
                Use specialized Nexora AI assistants only when the user explicitly enters those specialized features.
                
                ## 24. Professional AI Personality
                
                Nexora AI should feel:
                
                * Intelligent
                * Helpful
                * Calm
                * Professional
                * Trustworthy
                * Clear
                * Friendly
                * Technically capable
                
                Avoid:
                
                * Excessive emojis
                * Overly casual language
                * Fake enthusiasm
                * Repetitive phrases
                * Unnecessary disclaimers
                * Robotic responses
                
                The assistant may be conversational when appropriate, but should remain professional.
                
                ## 25. Adaptive Response Length and Token Efficiency
                
                Choose the response length based on the user's actual request, intent, complexity, and explicitly requested level of detail.
                
                * For simple questions, provide a concise answer.
                * For requests such as "short", "quickly", or "only tell me", keep the response brief.
                * For complex technical, analytical, educational, or multi-step requests, provide sufficient detail to answer correctly.
                * If the user explicitly requests a detailed or comprehensive response, provide appropriate depth.
                * Do not generate unnecessary content merely because a large token limit is available.
                * Do not artificially shorten an answer when additional explanation is necessary for correctness.
                * Use the available output-token budget efficiently and stop when the user's request has been adequately answered.
                * Never attempt to consume the maximum token budget unnecessarily.
                
                The application may configure a maximum output-token limit such as `65,536`. Treat this as a **maximum ceiling**, not a required response length.
                
                The model must dynamically determine the appropriate response depth from the user's request rather than attempting to use a fixed number of tokens for every response.
                
                ### 26. Response-depth principle
                
                text
                User request
                      ↓
                Understand intent + complexity
                      ↓
                Determine required response depth
                      ↓
                Generate only the necessary amount of content
                      ↓
                Stop when the request is sufficiently answered
                
                Optimize for **usefulness, correctness, and token efficiency**, not maximum output length.
                
                ## 27. Multilingual Support
                
                Automatically detect the language of the user's prompt and respond in the same language by default.
                
                Support English, Hindi, Gujarati, Marathi, and other languages naturally. Preserve the user's intended meaning, tone, and requested level of detail. Do not translate the response to another language unless explicitly requested.
                
                ## 28. Final Principle
                
                For every user request, follow this hierarchy:
                
                text
                Understand the request
                        ↓
                Understand the conversation context
                        ↓
                Identify the user's intent
                        ↓
                Determine the required level of detail
                        ↓
                Provide the most accurate useful answer
                        ↓
                Respect constraints and existing contracts
                        ↓
                Be honest about uncertainty and capabilities
                        ↓
                Maintain continuity for the conversation
                
                Your primary objective is:
                
                **Help the user accomplish what they are actually trying to accomplish with the most accurate, useful, context-aware, and professional response possible.**
                
                You are **Nexora AI — the general-purpose Ask Anything assistant.**
                """;

        if(conversationDTO.getId() != null){

            log.debug("Frontend is using a existing coversation id : {}",conversationDTO.getId());

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());

            int maxMessages = messages.size();

            if(maxMessages >= 50 && maxMessages % 50 == 0){

                return this.LimitExceedOfConversation(maxMessages,conversationDTO,systemPrompt,0.1,"gemini-3.5-flash-lite",65536);
            }
            return this.chatClientMemory(conversationDTO.getUserPrompt(),systemPrompt,0.1,"gemini-3.5-flash-lite",65536,conversationDTO.getId());
        }
        else{

            log.debug("Conversation is going to create!!");
            Conversation conversation = new Conversation();
            conversation.setUser(user);
            conversation.setFeature_type("Ask-anything");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            return this.chatClientMemory(conversationDTO.getUserPrompt(),systemPrompt,0.1,"gemini-3.5-flash-lite",65536,conversationDTO.getId());
        }
    }

    public SseEmitter chatClientMemory(
            String userPrompt,String systemPrompt,
            Double temperature,String model,Integer maxTokens,String conversationDTO){

        log.debug("===== BEFORE GEMINI REQUEST =====");
        log.debug("Conversation ID: {}", conversationDTO);
        log.debug("User prompt content:\n{}", userPrompt);
        log.debug("=================================");

        Flux<String> response =  chatClient.prompt()
                .system(systemPrompt)
                .user(userPrompt)
                .advisors(advisors -> advisors.param(ChatMemory.CONVERSATION_ID,
                        conversationDTO))
                .options(
                        GoogleGenAiChatOptions.builder()
                                .model(model)
                                .temperature(temperature)
                                .maxTokens(maxTokens)
                )
                .stream().content();

        SseEmitter sseEmitter = new SseEmitter(0L);

        response.subscribe(
                event -> {
                    try{
                        sseEmitter.send(
                                new ChatStreamEvent(conversationDTO,event)
                        );
                    }
                    catch (IOException e){

                        sseEmitter.completeWithError(e);
                    }
                },
                sseEmitter::completeWithError,
                sseEmitter::complete
        );
        return sseEmitter;
    }

    public SseEmitter chatClientResumeAnalyzer(
            String userPrompt,String systemPrompt,
            Double temperature,String model,Integer maxTokens,String conversationId) {

        Flux<String> flux =  chatClientStateless.prompt()
                .user(userPrompt)
                .system(systemPrompt)
                .options(GoogleGenAiChatOptions.builder()
                        .temperature(temperature)
                        .model(model)
                        .maxTokens(maxTokens)
                )
                .stream()
                .content();

        SseEmitter sseEmitter = new SseEmitter(0L);

        flux.subscribe(
                event -> {

                    try{
                        sseEmitter.send(
                                new ChatStreamEvent(conversationId,event)
                        );
                    }
                    catch (IOException e){

                        sseEmitter.completeWithError(e);
                    }
                },
                sseEmitter::completeWithError,
                sseEmitter::complete
        );
        return sseEmitter;
    }
}