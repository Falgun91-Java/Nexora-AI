import { apiPostJsonStream } from "./httpClient";

export function fetchProfileSummary(conversationId, userPrompt, options) {
  return apiPostJsonStream("/profile-summary", { id: conversationId, userPrompt }, options);
}
