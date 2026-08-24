import { apiPostJsonStream } from "./httpClient";

export function fetchProjectSuggestions(conversationId, userPrompt, options) {
  return apiPostJsonStream("/project-suggest", { id: conversationId, userPrompt }, options);
}
