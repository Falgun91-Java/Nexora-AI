import { apiPostMultipartWithProgress } from "./httpClient";

/**
 * Uploads a resume file for analysis.
 *
 * NEW contract (Resume Analyzer is now its own flow, decoupled from the
 * conversation/ChatMemory system used by the other features):
 *
 *   POST /api/v1/resume/analyzer
 *   consumes = multipart/form-data
 *   @RequestParam MultipartFile userPrompt
 *   -> ResumeAnalyzerDTO { resumeScore, resumeAnalysisSummary, matchedSkills,
 *                          missingSkills, skillRecommendations,
 *                          projectSuggestions, finalConclusion }
 *
 * No conversationId is sent or expected back — this endpoint is stateless
 * per-request, unlike the other features.
 */
export function analyzeResume(file, { onProgress, signal } = {}) {
  const formData = new FormData();
  formData.append("userPrompt", file);
  return apiPostMultipartWithProgress(`/resume/analyzer`, formData, {
    onProgress,
    signal,
  });
}
