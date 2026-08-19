import { apiPostJson } from "./httpClient";

export function submitCodingReview(conversationId, userPrompt, options) {
  return apiPostJson("/coding-review", { id: conversationId, userPrompt }, options);
}
