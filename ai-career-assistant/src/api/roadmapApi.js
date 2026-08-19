import { apiPostJson } from "./httpClient";

export function fetchRoadmap(conversationId, userPrompt, options) {
  return apiPostJson("/roadmap-assistant", { id: conversationId, userPrompt }, options);
}
