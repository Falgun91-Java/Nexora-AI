import { CHAT_FEATURES } from "./features";

// Features that still restore a conversation from the backend. Resume
// Analyzer is stateless (POST /resume/analyzer takes no conversationId and
// returns none), so it's excluded — it has nothing to restore, on any
// device.
const RESTORABLE_FEATURES = CHAT_FEATURES.filter((f) => f.key !== "resume");

/**
 * Deterministically pairs this account's backend conversations
 * (GET /api/v1/auths/conversation -> [{ id, userPrompt }]) with this app's
 * chat features.
 *
 * THE BUG THIS FIXES: the backend response has no field saying which
 * feature a conversation belongs to. The previous approach let each
 * FeaturePage claim "the next unclaimed conversation" the moment it
 * mounted — so the mapping depended on which page the person happened to
 * open first in that browser session. Open Roadmap first on desktop and it
 * grabs conversation A; reload on a phone and land on Interview first (a
 * different default route, a deep link, whatever) and Interview grabs
 * conversation A instead, while Roadmap now restores nothing. Same
 * account, same backend data, different result per device — exactly the
 * "stale/wrong" symptom this task describes.
 *
 * The fix: never let page-mount order decide. Sort the backend list by its
 * own `id` (a stable string already returned by the backend) and zip it
 * against a fixed feature order. Given the same backend response, this
 * produces the exact same featureKey -> conversation mapping every time,
 * regardless of navigation order, tab, browser, or device — no shared
 * mutable "claimed" state needed at all.
 */
export function computeRestoreAssignments(backendConversations) {
  const sorted = [...(backendConversations || [])]
    .filter((c) => c?.id)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const assignments = {};
  sorted.forEach((conversation, index) => {
    const feature = RESTORABLE_FEATURES[index];
    if (feature) assignments[feature.key] = conversation;
  });
  return assignments;
}
