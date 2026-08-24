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
// Returns List<ConversationDTO> for the currently authenticated user
// (identified server-side; no params needed). `id` is load-bearing;
// `userPrompt` is not guaranteed to be populated. ConversationDTO also
// carries `feature_type` (confirmed against the backend's ConversationDTO/
// ConversationServiceImpl) — restoreAssignment.js reads it (plus a couple
// of alternate castings, defensively) to attach each restored conversation
// to its ACTUAL feature, instead of guessing from prompt keywords or
// position. If a conversation ever restores to the wrong feature, it means
// FEATURE_TYPE_HINTS in restoreAssignment.js doesn't recognize this
// account's particular feature_type string yet — check the Network tab
// for the literal value and add it there.
// This is a read-only fetch — it does not create, replace, or regenerate
// any conversation id, and callers must not treat a failed/empty result as
// license to fabricate one.
export function fetchConversations(options) {
  return apiGetJson("/auths/conversation", options);
}
