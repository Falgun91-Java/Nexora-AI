import { apiPostMultipartJsonStream } from "./httpClient";

/**
 * Uploads a resume file for analysis.
 *
 * Updated contract — Resume Analyzer now participates in the same
 * conversation/ChatMemory lifecycle as every other feature:
 *
 *   POST /api/v1/resume/analyzer/{conversationId}
 *   consumes = multipart/form-data
 *   @RequestParam MultipartFile userPrompt
 *   produces = text/event-stream — JSON-wrapped `{ conversationId, content }`
 *   events, exactly like roadmap/interview/projects/coding-review/api-review.
 *
 * `conversationId` is a PATH segment, not a form field. For the very first
 * Resume Analyzer request of a new conversation, the frontend never
 * invents one — it sends the literal string "null" in that position
 * (mirrors the `id: null` convention every other feature sends in its
 * JSON body for a first request); the backend creates the conversation
 * and streams its real id back on the SSE events. Every subsequent
 * request for that same conversation must reuse the real id the backend
 * returned — never re-send "null", never a frontend-generated UUID, and
 * never another feature's id.
 *
 * `onChunk(previewText)` fires with the Markdown streamed so far.
 * `onConversationId(id)` fires exactly once, the moment the backend's id
 * first appears on the stream — callers should store it immediately so a
 * second request fired before this one settles can't re-send "null" and
 * cause the backend to spawn a duplicate conversation.
 *
 * Resolves with `{ data, conversationId }` — `data` is the final
 * concatenated Markdown/prose text, `conversationId` is the backend's id.
 */
export function analyzeResume(conversationId, file, { onProgress, onChunk, onConversationId, signal } = {}) {
  const formData = new FormData();
  formData.append("userPrompt", file);
  return apiPostMultipartJsonStream(`/resume/analyzer/${conversationId ?? "null"}`, formData, {
    onProgress,
    onChunk,
    onConversationId,
    signal,
  });
}
