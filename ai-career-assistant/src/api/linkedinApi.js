import { apiPostJson } from "./httpClient";

export function fetchProfileSummary(conversationId, userPrompt, options) {
  return apiPostJson("/profile-summary", { id: conversationId, userPrompt }, options);
}
