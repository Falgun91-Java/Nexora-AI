import { apiPostJson } from "./httpClient";

// Existing backend contract — do not rename fields, do not change the route.
// Base path is /api/v1 (added by httpClient) + /likes/messages/{id}.
//
//   POST /likes/messages/{conversationMessageId}
//     body:     ChatLikeRequest  { liked: Boolean, feedback: String }
//     response: ChatLikeResponse { id: Long, message: String, createOrRemoveTime: LocalDateTime }
//
// Same endpoint for both Like (liked: true) and Unlike (liked: false) —
// there is no separate unlike route. `id` in the path is the persisted
// ConversationMessage's own id, never the conversationId, a local frontend
// key, or a message's position in the array.

/**
 * Toggles the like state of one persisted assistant ConversationMessage.
 * `feedback` is optional for both Like and Unlike — pass null/undefined to
 * omit it, matching the backend's optional field.
 */
export function likeMessage(conversationMessageId, liked, feedback) {
  return apiPostJson(`/likes/messages/${conversationMessageId}`, {
    liked,
    feedback: feedback || null,
  });
}
