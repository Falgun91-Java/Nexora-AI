import { apiPostJson } from "./httpClient";

/**
 * Backend contract:
 *
 *   POST /api/v1/written-conversation-name
 *   Body: UserPromptDTO { userPrompt }
 *   -> UserPromptResponse
 *
 * UserPromptResponse's exact field name wasn't specified, so the response
 * is read defensively: whichever of these commonly-used field names shows
 * up first (in this priority order) is used as the title. If the backend
 * ever returns a plain string body instead of an object, that string is
 * used directly.
 */
const TITLE_FIELD_CANDIDATES = ["userPrompt", "writtenConversationName", "conversationName", "title", "name", "response"];

function extractTitle(body) {
  if (!body) return null;
  if (typeof body === "string") return body.trim() || null;
  for (const field of TITLE_FIELD_CANDIDATES) {
    const value = body[field];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export async function generateConversationTitle(userPrompt, options = {}) {
  const body = await apiPostJson("/written-conversation-name", { userPrompt }, options);
  const title = extractTitle(body);
  if (!title) throw new Error("Title generation response did not contain a usable title field.");
  return title;
}
