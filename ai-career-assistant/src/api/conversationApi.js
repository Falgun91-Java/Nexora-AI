import { apiGetJson, apiPostJson, apiPutJson } from "./httpClient";

// Existing backend contract — do not rename fields, do not change routes.
// Base path is /api/v1 (added by httpClient) + /conversations, and
// (separately) /messages/conversations for the create/persist endpoint.
//
//   POST /messages/conversations/{conversationId}   -> List<ConversationMessageDTO> (create/persist)
//   GET  /conversations/{conversationId}/messages    -> List<ConversationMessageDTO> (already-persisted)
//   GET  /conversations/{conversationId}/summaries    -> ConversationSummaryDTO
//   POST /conversations/{conversationId}              -> ConversationSummaryDTO (create)
//   PUT  /conversations/{summaryId}                    -> ConversationSummaryDTO (update)
//
// ConversationMessageDTO: { id, role, content, createdAt } — `id` is the
// persisted ConversationMessage's own id, used by LikeButton to call
// POST /likes/messages/{id}. The SSE stream itself still doesn't carry a
// per-message id (see ConversationContext's reconcileMessageIds for how a
// live message gets its id filled in after the fact).
//
// Two different endpoints return the same DTO shape depending on whether
// the ConversationMessage rows already exist:
//   - POST /messages/conversations/{conversationId}: called right after a
//     live exchange finishes, when this conversation's messages haven't
//     been persisted/fetched yet this session — creates/persists them and
//     returns the full list (used to fill in serverId for reconciliation).
//   - GET /conversations/{conversationId}/messages: called when restoring
//     a conversation that was already persisted in an earlier session
//     (cross-device/refresh restore) — the rows already exist, this just
//     loads them.
// Never call either when the conversation's messages are already present
// in frontend state — that's a pure waste of a backend/DB round trip.
//
// ConversationSummaryDTO: { id, conversationId, summary, updatedAt } — `id`
// is the summary row's own primary key and is what PUT /conversations/{summaryId}
// expects; conversationId is a separate value used only for the initial
// POST /conversations/{conversationId} (create). Do not use conversationId
// for the PUT call, and do not invent an id — always use the one the
// backend returned from the most recent create/update/GET call.

/** Create/persist this conversation's messages and return the full list. */
export function createConversationMessages(conversationId, options) {
  return apiPostJson(`/messages/conversations/${conversationId}`, undefined, options);
}

/** Retrieve the already-persisted messages for a conversation. */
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
