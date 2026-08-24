import { apiPostJsonStream } from "./httpClient";

export function submitCodingReview(conversationId, userPrompt, options) {
  return apiPostJsonStream("/coding-review", { id: conversationId, userPrompt }, options);
}
