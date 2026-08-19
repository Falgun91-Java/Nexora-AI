import { apiPostJson, apiGetJson } from "./httpClient";

// Base path is /api/v1 (added by httpClient) + /auths, matching the
// existing backend exactly: POST /api/v1/auths/signup, POST /api/v1/auths/login.

export function signUp({ userName, email, password, phoneNumber }, options) {
  return apiPostJson("/auths/signup", { userName, email, password, phoneNumber }, options);
}

export function signIn({ email, password }, options) {
  return apiPostJson("/auths/login", { email, password }, options);
}

// Matches the existing backend exactly: GET /api/v1/auths/conversation.
// Returns List<ConversationDTO> — [{ id, userPrompt }, ...] — for the
// currently authenticated user (identified server-side; no params needed).
// `userPrompt` is not guaranteed to be populated for this endpoint and is
// intentionally not required/validated here; only `id` is load-bearing.
// This is a read-only fetch — it does not create, replace, or regenerate
// any conversation id, and callers must not treat a failed/empty result as
// license to fabricate one.
export function fetchConversations(options) {
  return apiGetJson("/auths/conversation", options);
}
