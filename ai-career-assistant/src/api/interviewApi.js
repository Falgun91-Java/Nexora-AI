import { apiPostJson } from "./httpClient";

export function fetchInterviewPrep(conversationId, userPrompt, options) {
  return apiPostJson("/interview-assistant", { id: conversationId, userPrompt }, options);
}
