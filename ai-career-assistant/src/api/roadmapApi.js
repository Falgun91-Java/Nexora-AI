import { apiPostJsonStream } from "./httpClient";

export function fetchRoadmap(conversationId, userPrompt, options) {
  return apiPostJsonStream("/roadmap-assistant", { id: conversationId, userPrompt }, options);
}
