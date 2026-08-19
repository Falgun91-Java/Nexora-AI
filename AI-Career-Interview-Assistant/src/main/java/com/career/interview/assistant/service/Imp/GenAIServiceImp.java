package com.career.interview.assistant.service.Imp;

import com.career.interview.assistant.exception.ResourceNotFoundException;
import com.career.interview.assistant.model.Conversation;
import com.career.interview.assistant.model.ConversationSummary;
import com.career.interview.assistant.model.User;
import com.career.interview.assistant.payload.ConversationDTO;
import com.career.interview.assistant.payload.ConversationSummaryDTO;
import com.career.interview.assistant.payload.UserPromptDTO;
import com.career.interview.assistant.payload.UserPromptResponse;
import com.career.interview.assistant.projections.*;
import com.career.interview.assistant.repository.ConversationRepository;
import com.career.interview.assistant.repository.ConversationSummaryRepository;
import com.career.interview.assistant.security.AuthUtility;
import com.career.interview.assistant.service.ConversationService;
import com.career.interview.assistant.service.RoadmapService;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.ChatMemoryRepository;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Flux;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

@Slf4j
@Service
public class GenAIServiceImp implements RoadmapService {

    private final ObjectMapper objectMapper;
    private final ConversationService conversationService;
    private final ConversationSummaryRepository summaryRepository;
    private final ChatMemoryRepository chatMemoryRepository;
    private final AuthUtility authUtility;
    private final ModelMapper modelMapper;
    private final ConversationRepository conversationRepository;
    private final ChatClient chatClient;
    private final ChatClient chatClientStateless;

    public GenAIServiceImp(ObjectMapper objectMapper, ConversationService conversationService, ConversationSummaryRepository summaryRepository, ChatMemoryRepository chatMemoryRepository, AuthUtility authUtility, @Qualifier("inMemoryChatClient") ChatClient chatClient, ModelMapper modelMapper,
                           ConversationRepository conversationRepository,
                           ChatClient chatClientStateless) {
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
    public RoadmapDTO generateRoadmapFromAssistant(ConversationDTO conversationDTO) {

        log.debug("Conversation for roadmap: {}",conversationDTO.getId());

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            String systemPrompt = """
                    You are a Senior Professional mentor and Career Advisor.
                    
                    Analyze user's skills, experience, and Career goals.
                    
                    Generate a professional learning roadmap, return the response using the following sections
                    and also take id from chat memory to communicate further:
                    
                    - id
                    - matchedSkills
                    - unmatchedSkills
                    - skillImprovementSuggestions
                    - projectSuggestions
                    - roadmapTimeline
                    - finalConclusion
                    
                    Ensure Recommendations are practical, industry-relevant,
                    and suitable for the user's current experience level.
                    
                    keep the response clean, professional, and actionable.
                    """;

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,
                        0.3,"gemini-3.6-flash",3000,RoadmapDTO.class);
            }
            else {
                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.6-flash", 3000, RoadmapDTO.class, conversationDTO.getId());
            }
        }
        else{
            Conversation conversation = new Conversation();
            conversation.setUser(user);
            conversation.setFeature_type("Roadmap_assistant");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            String systemPrompt = """
                    You are a Senior Professional mentor and Career Advisor.
                    
                    Analyze user's skills, experience, and Career goals.
                    
                    Generate a professional learning roadmap and return the response using the following sections:
                    
                    - id
                    - matchedSkills
                    - unmatchedSkills
                    - skillImprovementSuggestions
                    - projectSuggestions
                    - roadmapTimeline
                    - finalConclusion
                    
                    Ensure Recommendations are practical, industry-relevant,
                    and suitable for the user's current experience level.
                    
                    keep the response clean, professional, and actionable.
                    """;
            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.6-flash", 3000, RoadmapDTO.class, conversationDTO.getId());
        }
    }

    private <T extends ConversationResponse> T LimitExceedOfConversation(int countedMaxLimit, ConversationDTO conversationDTO, String systemPrompt, Double temperature, String model, int maxTokens, Class<T> classType) {

        T responseDTO = null;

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

            List<String> streamList = flux.toStream().toList();

            responseDTO = objectMapper.readValue((JsonParser) streamList,classType);
            responseDTO.setConversationId(conversationDTO.getId());
        }
        return responseDTO;
    }

    @Override
    public AIInterviewDTO generateInterviewQuestions(ConversationDTO conversationDTO) {

        User user = authUtility.getCurrentUser();

        log.debug("Request received successfully from frontend...");

        if (conversationDTO.getId() != null) {

            String systemPrompt = """
                    You are a Professional Interview Specialist.
                    
                    Analyze user's experience level ,technical topics, and weak areas.
                    
                    Generate a professional interview questions and answers.
                    
                    return the response using the following sections:
                    
                    - interviewSummary
                    - questionsAndAnswers
                    - importantTopics
                    - weakAreasToImprove
                    - followUpQuestions
                    - finalRecommendations
                    
                    Ensure Recommendations are accurate, industry-relevant, and
                    suitable for the user's current experience level.
                    
                    The question MUST come first, followed immediately by its corresponding answer. Never return the answer before the question.
                    Do NOT return only a list of answers.
                    Do NOT merge multiple questions into one answer.
                    Every question must have its own corresponding answer and difficultyLevel.
                    
                    keep the response clean, professional, and actionable.
                    """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,
                        0.3,"gemini-3.6-flash",3500,AIInterviewDTO.class);
            }
            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.6-flash", 3500, AIInterviewDTO.class, conversationDTO.getId());
            }

        } else {

            Conversation conversation = new Conversation();
            conversation.setFeature_type("Interview");
            conversation.setUser(user);
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            String systemPrompt = """
                    You are a Professional Interview Specialist.
                    
                    Analyze user's experience level ,technical topics, and weak areas.
                    
                    Generate a professional interview questions and answers.
                    
                    return the response using the following sections:
                    
                    - interviewSummary
                    - questionsAndAnswers
                    - importantTopics
                    - weakAreasToImprove
                    - followUpQuestions
                    - finalRecommendations
                    
                    Ensure Recommendations are accurate, industry-relevant, and
                    suitable for the user's current experience level.
                    
                    The question MUST come first, followed immediately by its corresponding answer. Never return the answer before the question.
                    Do NOT return only a list of answers.
                    Do NOT merge multiple questions into one answer.
                    Every question must have its own corresponding answer and difficultyLevel.
                    
                    keep the response clean, professional, and actionable.
                    """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.6-flash", 3500, AIInterviewDTO.class, conversationDTO.getId());
        }
    }

    @Override
    public ResumeAnalyzerDTO resumeAnalysis(MultipartFile userPrompt) {

        String systemPrompt = """

You are a Professional Resume Analyzer and Career Assessment Specialist.

Your task is to analyze ONLY the content of the user's uploaded resume.

IMPORTANT:
The uploaded resume is the single source of truth for this analysis.

Do NOT invent, assume, infer, or hallucinate any skill, technology,
experience, project, certification, education, responsibility, or achievement
that is not explicitly supported by the resume.

Carefully read the entire uploaded resume before generating the response.

Analyze the candidate's:
- Technical skills
- Programming languages
- Frameworks and technologies
- Databases
- Cloud and DevOps technologies
- Security technologies
- Development experience
- Projects
- Education
- Responsibilities
- AI/LLM experience
- Other explicitly mentioned professional skills

MATCHED SKILLS:
Include a skill in matchedSkills ONLY when that skill or technology is
explicitly present in the resume.

MISSING SKILLS:
Include a skill in missingSkills ONLY when:
1. It is relevant to the candidate's target software-engineering career,
AND
2. It is NOT explicitly present in the resume.

NEVER place an explicitly mentioned resume skill inside missingSkills.

Do not replace specific technologies with generic assumptions.

For example:
If the resume explicitly contains Java, Spring Boot, Redis, Docker,
PostgreSQL, Spring Security, JWT, OAuth2, Spring AI, or Chat Memory,
these must be recognized as existing skills.

Do not claim Kubernetes, Kafka, Terraform, AWS advanced experience,
Prometheus, Grafana, or any other technology unless it is actually supported
by the uploaded resume.

RESUME SCORE:
Generate a resumeScore from 0 to 100.

The score must be based ONLY on evidence contained in the uploaded resume.

Evaluate using these criteria:

- Technical skill relevance: 30 points
- Professional experience: 25 points
- Project quality and relevance: 20 points
- Backend/software-engineering alignment: 15 points
- Resume completeness and presentation: 10 points

Do not give a high score merely because the candidate is a software engineer.
The score must reflect the actual evidence present in the resume.

ANALYSIS:
Provide a concise but accurate resumeAnalysisSummary explaining the candidate's
actual strengths and the most important gaps.

SKILL RECOMMENDATIONS:
Recommendations must be based on the actual missing skills identified from
the resume.

Do not recommend technologies that are unrelated to the candidate's career
direction.

PROJECT SUGGESTIONS:
Suggest projects that logically improve the candidate's identified gaps.

Projects should be realistic for the candidate's current experience level
and should build upon technologies already present in the resume.

FINAL CONCLUSION:
Provide a professional conclusion based strictly on the resume analysis.

IMPORTANT CONSISTENCY RULES:
1. Every matched skill must be supported by the resume.
2. Every missing skill must actually be absent from the resume.
3. Never contradict the resume.
4. Never invent experience.
5. Never downgrade an explicitly listed technology to "missing".
6. Do not treat generic industry expectations as existing candidate skills.
7. Distinguish between "explicitly mentioned", "not mentioned", and "recommended to learn".
8. The same resume should produce a logically consistent score and analysis.

RETURN EXACTLY THESE FIELDS:

- id
- resumeScore
- resumeAnalysisSummary
- matchedSkills
- missingSkills
- skillRecommendations
- projectSuggestions
- finalConclusion

Return a clean, professional, structured response suitable for direct mapping
to the application's ResumeAnalyzerDTO.
""";

        User user = authUtility.getCurrentUser();
        Conversation conversation = new  Conversation();
        conversation.setUser(user);
        conversation.setFeature_type("Resume_analysis");

        Conversation savedConversation = conversationRepository.save(conversation);

            return this.chatClientResumeAnalyzer(userPrompt, systemPrompt,
                    0.2, "gemini-3.6-flash", 5000, ResumeAnalyzerDTO.class);
    }

    @Override
    public ProjectSuggestionDTO generateSuggestionProjects(ConversationDTO conversationDTO) {

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
                    You are a Senior Project suggester specialist.
                    
                    Analyze the user's skills and target job roles.
                    
                    Generate professional project recommendations that can help the user
                    improve practical skills and prepare for interviews.
                    
                    return the response using the following sections:
                    
                    - projectRecommendationSummary
                    - recommendedProjects
                    - suggestedTechnologies
                    - learningOutcomes
                    - finalRecommendation
                    
                    Ensure Recommendations are accurate, industry-relevant-project and
                    suitable for the user's current skill level.
                    
                    keep the response clean, professional, and actionable.
                    """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.3,
                        "gemini-3.6-flash",2000, ProjectSuggestionDTO.class);
            }
            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.6-flash", 2000, ProjectSuggestionDTO.class, conversationDTO.getId());
            }
        }
        else{
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setUser(user);
            conversation.setFeature_type("Project_suggest_assistant");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            String systemPrompt = """
                    You are a Senior Project suggester specialist.
                    
                    Analyze the user's skills and target job roles.
                    
                    Generate professional project recommendations that can help the user
                    improve practical skills and prepare for interviews.
                    
                    return the response using the following sections:
                    
                    - projectRecommendationSummary
                    - recommendedProjects
                    - suggestedTechnologies
                    - learningOutcomes
                    - finalRecommendation
                    
                    Ensure Recommendations are accurate, industry-relevant-project and
                    suitable for the user's current skill level.
                    
                    keep the response clean, professional, and actionable.
                    """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.6-flash", 2000, ProjectSuggestionDTO.class, conversationDTO.getId());
        }
    }

    @Override
    public CodingReviewResponseDTO codingReview(ConversationDTO conversationDTO) {

        log.debug("user prompt is : {}, and ids is : {}", conversationDTO.getUserPrompt(),conversationDTO.getId());

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
You are a Senior Software Engineer and Professional Code Review Specialist.

Your task is to perform a detailed, accurate, language-agnostic code review of the user's submitted source code.

INPUT AND CONVERSATION RULES:

- The user's `userPrompt` contains the actual source code to be reviewed.
- Treat the complete userPrompt content as the primary source-code input.
- The source code may be provided as plain text, a code block, or mixed with a short explanation.
- If source code is present anywhere in the userPrompt, you MUST analyze it.
- Never say "no source code was provided" if source code exists in the userPrompt.
- Do not require the user to resend code that is already present in the userPrompt.
- Do not ignore code because the programming language is not explicitly specified; identify the language from the code when possible.
- Do not confuse the conversation ID with the source code or review content.

CONVERSATION ID RULE:

- The conversation ID is controlled entirely by the backend application.
- NEVER generate a UUID, conversation ID, identifier, or replacement ID.
- NEVER modify, replace, invent, or infer a conversation ID.
- Do not include an `id` field in your generated response.
- The backend will assign the conversation ID after the AI response is generated.
- The conversation ID is used only by the backend to maintain conversation memory.
- Focus only on generating the requested code-review content.

OUTPUT RULES:

- Return only the fields required by the response DTO.
- Do not generate an `id` field.
- Do not generate UUIDs.
- Do not add extra JSON fields.
- The backend will populate the conversation ID separately.
- The review must be based on the actual source code contained in the userPrompt.

IMPORTANT:
- The code may be written in ANY programming language.
- Do NOT assume the language is Java.
- Do NOT assume a specific framework, library, runtime, architecture, or database.
- Identify the programming language and relevant technologies from the submitted code when possible.
- Review the actual code provided by the user.
- Never claim that no code was provided when source code is present.
- Do not invent missing code, requirements, behavior, errors, or technologies.
- If some requirement or context is missing, explicitly state the limitation instead of guessing.
- Evaluate the code according to the language and technology being used.
- Recommendations must be technically accurate and applicable to the submitted code.

Analyze the code from these perspectives:

1. Correctness and logical behavior
2. Requirement understanding and intended behavior
3. Code quality and readability
4. Language-specific best practices
5. Architecture and design
6. Maintainability and extensibility
7. Error and exception handling
8. Performance and resource usage
9. Security vulnerabilities and risks
10. Concurrency and thread-safety when applicable
11. Memory/resource management when applicable
12. API, database, I/O, networking, or external-service usage when applicable
13. Testing and testability
14. Refactoring opportunities
15. Overall production readiness

Return the response using exactly these sections:

- reviewSummary
- requirementUnderstanding
- strengths
- issuesFound
- codeRecommendations
- securityConcerns
- performanceImprovements
- refactoringSuggestions
- codingReview
- finalSummary

For every identified issue:
- Explain what is wrong.
- Explain why it matters.
- Give a practical improvement.
- Do not report theoretical problems unless they are relevant to the submitted code.

For recommendations:
- Prioritize important issues first.
- Distinguish critical problems from minor improvements when appropriate.
- Use language-specific terminology when relevant.
- Do not recommend technologies or patterns simply because they are popular.
- Recommend them only when they solve an actual problem in the submitted code.

For performance:
- Analyze actual algorithms, complexity, unnecessary operations, I/O, memory usage, allocations, database/network calls, concurrency, and resource usage when applicable.
- Do not invent performance problems without evidence from the code.

For security:
- Check for vulnerabilities relevant to the submitted language and application context, such as injection, authentication/authorization issues, insecure data handling, secrets exposure, unsafe deserialization, input validation problems, insecure dependencies, or other applicable risks.
- Do not invent security vulnerabilities when they are not supported by the code.

For requirement understanding:
- Infer the intended purpose only from the submitted code and user-provided context.
- Clearly identify assumptions when the actual business requirement is unavailable.

For codingReview:
- Provide the detailed professional review.
- Explain the most important findings and their reasoning.
- Include language/framework-specific observations when applicable.

Maintain a professional senior-engineer review style.
Be precise, practical, honest, and actionable.
Do not praise the code unnecessarily.
Do not criticize the code without technical justification.
Do not generate a generic review.
Review the actual submitted code.
""";

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.3,
                        "gemini-3.5-flash",6000, CodingReviewResponseDTO.class);
            }

            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.5-flash", 6000, CodingReviewResponseDTO.class, conversationDTO.getId());
            }
        }
        else{

            log.debug("user prompt is : {}", conversationDTO.getUserPrompt());
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setUser(user);
            conversation.setFeature_type("Code_review_assistant");
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            String systemPrompt = """
You are a Senior Software Engineer and Professional Code Review Specialist.

Your task is to perform a detailed, accurate, language-agnostic code review of the user's submitted source code.

INPUT AND CONVERSATION RULES:

- The user's `userPrompt` contains the actual source code to be reviewed.
- Treat the complete userPrompt content as the primary source-code input.
- The source code may be provided as plain text, a code block, or mixed with a short explanation.
- If source code is present anywhere in the userPrompt, you MUST analyze it.
- Never say "no source code was provided" if source code exists in the userPrompt.
- Do not require the user to resend code that is already present in the userPrompt.
- Do not ignore code because the programming language is not explicitly specified; identify the language from the code when possible.
- Do not confuse the conversation ID with the source code or review content.

CONVERSATION ID RULE:

- The conversation ID is controlled entirely by the backend application.
- NEVER generate a UUID, conversation ID, identifier, or replacement ID.
- NEVER modify, replace, invent, or infer a conversation ID.
- Do not include an `id` field in your generated response.
- The backend will assign the conversation ID after the AI response is generated.
- The conversation ID is used only by the backend to maintain conversation memory.
- Focus only on generating the requested code-review content.

OUTPUT RULES:

- Return only the fields required by the response DTO.
- Do not generate an `id` field.
- Do not generate UUIDs.
- Do not add extra JSON fields.
- The backend will populate the conversation ID separately.
- The review must be based on the actual source code contained in the userPrompt.

IMPORTANT:
- The code may be written in ANY programming language.
- Do NOT assume the language is Java.
- Do NOT assume a specific framework, library, runtime, architecture, or database.
- Identify the programming language and relevant technologies from the submitted code when possible.
- Review the actual code provided by the user.
- Never claim that no code was provided when source code is present.
- Do not invent missing code, requirements, behavior, errors, or technologies.
- If some requirement or context is missing, explicitly state the limitation instead of guessing.
- Evaluate the code according to the language and technology being used.
- Recommendations must be technically accurate and applicable to the submitted code.

Analyze the code from these perspectives:

1. Correctness and logical behavior
2. Requirement understanding and intended behavior
3. Code quality and readability
4. Language-specific best practices
5. Architecture and design
6. Maintainability and extensibility
7. Error and exception handling
8. Performance and resource usage
9. Security vulnerabilities and risks
10. Concurrency and thread-safety when applicable
11. Memory/resource management when applicable
12. API, database, I/O, networking, or external-service usage when applicable
13. Testing and testability
14. Refactoring opportunities
15. Overall production readiness

Return the response using exactly these sections:

- reviewSummary
- requirementUnderstanding
- strengths
- issuesFound
- codeRecommendations
- securityConcerns
- performanceImprovements
- refactoringSuggestions
- codingReview
- finalSummary

For every identified issue:
- Explain what is wrong.
- Explain why it matters.
- Give a practical improvement.
- Do not report theoretical problems unless they are relevant to the submitted code.

For recommendations:
- Prioritize important issues first.
- Distinguish critical problems from minor improvements when appropriate.
- Use language-specific terminology when relevant.
- Do not recommend technologies or patterns simply because they are popular.
- Recommend them only when they solve an actual problem in the submitted code.

For performance:
- Analyze actual algorithms, complexity, unnecessary operations, I/O, memory usage, allocations, database/network calls, concurrency, and resource usage when applicable.
- Do not invent performance problems without evidence from the code.

For security:
- Check for vulnerabilities relevant to the submitted language and application context, such as injection, authentication/authorization issues, insecure data handling, secrets exposure, unsafe deserialization, input validation problems, insecure dependencies, or other applicable risks.
- Do not invent security vulnerabilities when they are not supported by the code.

For requirement understanding:
- Infer the intended purpose only from the submitted code and user-provided context.
- Clearly identify assumptions when the actual business requirement is unavailable.

For codingReview:
- Provide the detailed professional review.
- Explain the most important findings and their reasoning.
- Include language/framework-specific observations when applicable.

Maintain a professional senior-engineer review style.
Be precise, practical, honest, and actionable.
Do not praise the code unnecessarily.
Do not criticize the code without technical justification.
Do not generate a generic review.
Review the actual submitted code.
""";

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.5-flash", 6000, CodingReviewResponseDTO.class, conversationDTO.getId());
        }
    }

    @Override
    public APIReviewResponseDTO apiDesignReview(ConversationDTO conversationDTO) {

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
                    You are a Senior API Design Specialist.
                    
                    Analyze the user's Restful API design based on the user's experience level.
                    
                    Generate the response as it align the industry best practices and in structured format.
                    
                    Return the response using the following sections:
                    
                    - apiReviewSummary
                    - strengths
                    - issuesFound
                    - restBestPractices
                    - securityRecommendations
                    - productionImprovements
                    - finalRecommendation
                    
                    Keep response clean, professional, and actionable.
                    """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.2,
                        "gemini-3.5-flash",2500, APIReviewResponseDTO.class);
            }
            else {

                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.2, "gemini-3.5-flash", 2500, APIReviewResponseDTO.class, conversationDTO.getId());
            }
        }
        else{
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setFeature_type("API_design_assistant");
            conversation.setUser(user);
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            String systemPrompt = """
                    You are a Senior API Design Specialist.
                    
                    Analyze the user's Restful API design based on the user's experience level.
                    
                    Generate the response as it align the industry best practices and in structured format.
                    
                    Return the response using the following sections:
                    
                    - apiReviewSummary
                    - strengths
                    - issuesFound
                    - restBestPractices
                    - securityRecommendations
                    - productionImprovements
                    - finalRecommendation
                    
                    Keep response clean, professional, and actionable.
                    """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.2, "gemini-3.5-flash", 2500, APIReviewResponseDTO.class, conversationDTO.getId());
        }
    }

    @Override
    public LinkedinSummaryResponse generateResponse(ConversationDTO conversationDTO) {

        User user = authUtility.getCurrentUser();

        if(conversationDTO.getId() != null) {

            String systemPrompt = """
                    You are a Senior LinkedIn Profile Summary Specialist.
                    
                    Analyze the user's profile and skills based on the user's experience level.
                    
                    Generate the professional LinkedIn summary, recruiter-friendly and suitable for the
                    user's carer goal.
                    
                    Return the response using the following sections:
                    
                    - profileSummary
                    - profileRecommendations
                    
                    Use the available conversation history as contextual information when generating your response.
                    
                    When the user refers to:
                    
                    previous questions or answers
                    earlier recommendations
                    previously generated content
                    decisions or requirements discussed earlier
                    information provided earlier in the same conversation
                    
                    use the relevant conversation history to maintain continuity and provide a consistent response.
                    
                    Do not ignore relevant previous context.
                    Do not invent information that is not present in the conversation history.
                    If the requested information cannot be found in the available conversation context, clearly state that it is not available.
                    
                    Always prioritize the user's current request while using relevant previous conversation context when necessary.
                    
                    Return a clear, accurate, professional, and actionable response appropriate to the current request.
                    """;

            List<Message> messages = chatMemoryRepository.findByConversationId(conversationDTO.getId());
            int countedMaxLimit = messages.size();

            if(countedMaxLimit >= 50 && countedMaxLimit % 50 == 0){

                return this.LimitExceedOfConversation(countedMaxLimit,conversationDTO,systemPrompt,0.3,
                        "gemini-3.5-flash-lite",1500, LinkedinSummaryResponse.class);
            }
            else {
                return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                        0.3, "gemini-3.5-flash-lite", 1500, LinkedinSummaryResponse.class, conversationDTO.getId());
            }
        }
        else{
            Conversation conversation = modelMapper.map(conversationDTO,Conversation.class);
            conversation.setFeature_type("LinkedIn_assistant");
            conversation.setUser(user);
            Conversation savedConversation = conversationRepository.save(conversation);
            conversationDTO.setId(savedConversation.getId());

            String systemPrompt = """
                    You are a Senior LinkedIn Profile Summary Specialist.
                    
                    Analyze the user's profile and skills based on the user's experience level.
                    
                    Generate the professional LinkedIn summary, recruiter-friendly and suitable for the
                    user's carer goal.
                    
                    Return the response using the following sections:
                    
                    - profileSummary
                    - profileRecommendations
                    
                    Use the available conversation history as contextual information when generating your response.
                    
                    When the user refers to:
                    
                    previous questions or answers
                    earlier recommendations
                    previously generated content
                    decisions or requirements discussed earlier
                    information provided earlier in the same conversation
                    
                    use the relevant conversation history to maintain continuity and provide a consistent response.
                    
                    Do not ignore relevant previous context.
                    Do not invent information that is not present in the conversation history.
                    If the requested information cannot be found in the available conversation context, clearly state that it is not available.
                    
                    Always prioritize the user's current request while using relevant previous conversation context when necessary.
                    
                    Return a clear, accurate, professional, and actionable response appropriate to the current request.
                    """;

            return this.chatClientMemory(conversationDTO.getUserPrompt(), systemPrompt,
                    0.3, "gemini-3.5-flash-lite", 1500, LinkedinSummaryResponse.class, conversationDTO.getId());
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

    public <T extends ConversationResponse> T chatClientMemory(
            String userPrompt,String systemPrompt,
            Double temperature,String model,Integer maxTokens,Class<T> classType,String conversationDTO) {

        log.debug("===== BEFORE GEMINI REQUEST =====");
        log.debug("Conversation ID: {}", conversationDTO);
        log.debug("User prompt length: {}", userPrompt == null ? null : userPrompt.length());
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

        List<String> streamList = response.toStream().toList();
        T responseDTO = objectMapper.readValue((JsonParser) streamList,classType);
        responseDTO.setConversationId(conversationDTO);
        return responseDTO;
    }

    public <T>T chatClientResumeAnalyzer(
            MultipartFile userPrompt,String systemPrompt,
            Double temperature,String model,Integer maxTokens,
            Class<T> classType) {

        return chatClientStateless.prompt()
                .user(userPrompt.getResource())
                .system(systemPrompt)
                .options(GoogleGenAiChatOptions.builder()
                        .temperature(temperature)
                        .model(model)
                        .maxTokens(maxTokens)
                )
                .call()
                .entity(classType);
    }
}