import { apiGetJson, apiPostJson, apiPutJson } from "./httpClient";

// Existing backend contract — do not rename fields, do not change routes.
// Base path is /api/v1 (added by httpClient) + /conversations.
//
//   GET  /conversations/{conversationId}/messages   -> List<ConversationMessageDTO>
//   GET  /conversations/{conversationId}/summaries   -> ConversationSummaryDTO
//   POST /conversations/{conversationId}            -> ConversationSummaryDTO (create)
//   PUT  /conversations/{summaryId}                 -> ConversationSummaryDTO (update)
//
// ConversationMessageDTO: { role, content, createdAt }
// ConversationSummaryDTO: { id, conversationId, summary, updatedAt } — `id`
// is the summary's own primary key and is what PUT /conversations/{summaryId}
// expects; conversationId is a separate value and must not be used there.

/** Retrieve the persisted messages for a conversation. */
export function fetchConversationMessages(conversationId, options) {
  return apiGetJson(`/conversations/${conversationId}/messages`, options);
}

/** Retrieve the current persisted summary for a conversation. */
export function fetchConversationSummary(conversationId, options) {
  return apiGetJson(`/conversations/${conversationId}/summaries`, options);
}

/** Create/generate the first summary for a conversation. */
export function createConversationSummary(conversationId, options) {
  return apiPostJson(`/conversations/${conversationId}`, undefined, options);
}

/** Update an existing summary. Note: keyed by summaryId, not conversationId. */
export function updateConversationSummary(summaryId, options) {
  return apiPutJson(`/conversations/${summaryId}`, undefined, options);
}
