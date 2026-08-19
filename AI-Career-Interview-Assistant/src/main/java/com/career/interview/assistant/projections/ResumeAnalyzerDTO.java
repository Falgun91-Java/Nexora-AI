package com.career.interview.assistant.projections;

import lombok.Data;

import java.util.List;

@Data
public class ResumeAnalyzerDTO{
        Integer resumeScore;
        String resumeAnalysisSummary;
        List<String> matchedSkills;
        List<String> missingSkills;
        List<String> skillRecommendations;
        List<String> projectSuggestions;
        String finalConclusion;
}