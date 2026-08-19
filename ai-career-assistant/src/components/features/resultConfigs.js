import {
  Target, XCircle, TrendingUp, FolderKanban, CalendarClock, Flag,
  ClipboardList, HelpCircle, BookOpen, AlertTriangle, MessagesSquare, Sparkles,
  FileCheck, ListChecks, ShieldAlert, Gauge, Wrench, FileText,
  Layers, ShieldCheck, Rocket,
} from "lucide-react";

/**
 * Maps each feature's backend DTO fields to a display section:
 * label, icon, tone, and rendering hint ("pill" for tag-like arrays).
 * Order here defines render order. Fields absent from the response
 * are simply skipped by StructuredResult.
 */
export const RESULT_CONFIGS = {
  roadmap: [
    { key: "matchedSkills", label: "Matched Skills", icon: Target, tone: "success", hint: "pill" },
    { key: "unmatchedSkills", label: "Skill Gaps", icon: XCircle, tone: "warning", hint: "pill" },
    { key: "skillImprovementSuggestions", label: "Improvement Suggestions", icon: TrendingUp },
    { key: "projectSuggestions", label: "Recommended Projects", icon: FolderKanban },
    { key: "roadmapTimeline", label: "Roadmap Timeline", icon: CalendarClock },
    { key: "finalConclusion", label: "Final Conclusion", icon: Flag, tone: "success" },
  ],
  interview: [
    { key: "interviewSummary", label: "Interview Summary", icon: ClipboardList },
    { key: "questionsAndAnswers", label: "Questions & Answers", icon: HelpCircle },
    { key: "importantTopics", label: "Important Topics", icon: BookOpen, hint: "pill" },
    { key: "weakAreasToImprove", label: "Weak Areas to Improve", icon: AlertTriangle, tone: "warning" },
    { key: "followUpQuestions", label: "Follow-up Questions", icon: MessagesSquare },
    { key: "finalRecommendations", label: "Final Recommendations", icon: Sparkles, tone: "success" },
  ],
  resume: [
    { key: "resumeScore", label: "Resume Score", icon: Gauge, hint: "score" },
    { key: "resumeAnalysisSummary", label: "Analysis Summary", icon: FileCheck },
    { key: "matchedSkills", label: "Matched Skills", icon: Target, tone: "success", hint: "pill" },
    { key: "missingSkills", label: "Missing Skills", icon: XCircle, tone: "warning", hint: "pill" },
    { key: "skillRecommendations", label: "Skill Recommendations", icon: TrendingUp },
    { key: "projectSuggestions", label: "Project Suggestions", icon: FolderKanban },
    { key: "finalConclusion", label: "Final Conclusion", icon: Flag, tone: "success" },
  ],
  projects: [
    { key: "projectRecommendationSummary", label: "Summary", icon: ClipboardList },
    { key: "recommendedProjects", label: "Recommended Projects", icon: FolderKanban },
    { key: "suggestedTechnologies", label: "Suggested Technologies", icon: Layers, hint: "pill" },
    { key: "learningOutcomes", label: "Learning Outcomes", icon: BookOpen },
    { key: "finalRecommendation", label: "Final Recommendation", icon: Sparkles, tone: "success" },
  ],
  codingReview: [
    { key: "reviewSummary", label: "Review Summary", icon: ClipboardList },
    { key: "requirementUnderstanding", label: "Requirement Understanding", icon: ListChecks },
    { key: "strengths", label: "Strengths", icon: Target, tone: "success" },
    { key: "issuesFound", label: "Issues Found", icon: AlertTriangle, tone: "warning" },
    { key: "codeRecommendations", label: "Code Recommendations", icon: Wrench },
    { key: "securityConcerns", label: "Security Concerns", icon: ShieldAlert, tone: "danger" },
    { key: "performanceImprovements", label: "Performance Improvements", icon: Gauge },
    { key: "refactoringSuggestions", label: "Refactoring Suggestions", icon: Wrench },
    { key: "codingReview", label: "Detailed Review", icon: FileText },
    { key: "finalSummary", label: "Final Summary", icon: Flag, tone: "success" },
  ],
  apiReview: [
    { key: "apiReviewSummary", label: "Review Summary", icon: ClipboardList },
    { key: "strengths", label: "Strengths", icon: Target, tone: "success" },
    { key: "issuesFound", label: "Issues Found", icon: AlertTriangle, tone: "warning" },
    { key: "restBestPractices", label: "REST Best Practices", icon: BookOpen },
    { key: "securityRecommendations", label: "Security Recommendations", icon: ShieldCheck, tone: "danger" },
    { key: "productionImprovements", label: "Production Improvements", icon: Rocket },
    { key: "finalRecommendation", label: "Final Recommendation", icon: Sparkles, tone: "success" },
  ],
  linkedin: [
    { key: "profileSummary", label: "Profile Summary", icon: FileText },
    { key: "profileRecommendations", label: "Recommendations", icon: TrendingUp },
  ],
};
