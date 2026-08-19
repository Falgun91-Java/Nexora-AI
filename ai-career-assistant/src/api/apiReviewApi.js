import { apiPostJson } from "./httpClient";

export function submitApiReview(conversationId, userPrompt, options) {
  return apiPostJson("/api-review", { id: conversationId, userPrompt }, options);
}
