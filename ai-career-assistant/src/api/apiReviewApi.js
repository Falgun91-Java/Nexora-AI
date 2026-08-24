import { apiPostJsonStream } from "./httpClient";

// ConversationDTO also carries `feature_type` (see GenAIController's
// apiReviewFromAssistant). Confirmed via direct backend testing: a POST
// with `feature_type: "API_design_assistant"` set returns 200 and streams
// correctly; earlier requests from this file omitted the field entirely.
// roadmapService.apiDesignReview(conversationDTO) reads it, so it must be
// sent — not left for the backend to infer, the way roadmap/interview's
// dedicated service methods can.
const FEATURE_TYPE = "API_design_assistant";

export function submitApiReview(conversationId, userPrompt, options) {
  return apiPostJsonStream(
    "/api-review",
    { id: conversationId, userPrompt, feature_type: FEATURE_TYPE },
    options
  );
}
