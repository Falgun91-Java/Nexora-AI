import { apiPostJsonStream } from "./httpClient";

export function fetchInterviewPrep(conversationId, userPrompt, options) {
  return apiPostJsonStream("/interview-assistant", { id: conversationId, userPrompt }, options);
}
