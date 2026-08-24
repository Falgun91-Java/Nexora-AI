import { apiPostJsonStream } from "./httpClient";

// ConversationDTO contract for this endpoint (existing backend DTO — do
// not rename fields, do not invent new ones):
//   { id, userPrompt, feature_type }
// feature_type is required so the backend's GenAIController can route
// this to the Ask Anything assistant, same as API Review's
// feature_type: "API_design_assistant" (see apiReviewApi.js).
const FEATURE_TYPE = "ASK_ANYTHING";

/**
 * POST /api/v1/ask-anything
 *
 * Follows the exact same conversation-id lifecycle as every other
 * feature: `conversationId` is `null` for a brand-new conversation (the
 * backend creates it and returns its real id on the SSE stream — see
 * api/httpClient's apiPostJsonStream / onConversationId), and the
 * caller (FeaturePage) is responsible for reusing the backend-returned
 * id on every subsequent request for this same conversation. This
 * function never generates or invents an id itself.
 */
export function askAnything(conversationId, userPrompt, options) {
  return apiPostJsonStream(
    "/ask-anything",
    { id: conversationId, userPrompt, feature_type: FEATURE_TYPE },
    options
  );
}
