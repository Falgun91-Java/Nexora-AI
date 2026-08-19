import { apiPostJson } from "./httpClient";

export function fetchProjectSuggestions(conversationId, userPrompt, options) {
  return apiPostJson("/project-suggest", { id: conversationId, userPrompt }, options);
}
