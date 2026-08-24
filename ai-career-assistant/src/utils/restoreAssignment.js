import { CHAT_FEATURES } from "./features";

// Features that still restore a conversation from the backend. Resume
// Analyzer is stateless (POST /resume/analyzer takes no conversationId and
// returns none), so it's excluded — it has nothing to restore, on any
// device.
const RESTORABLE_FEATURES = CHAT_FEATURES.filter((f) => f.key !== "resume");

// Substrings matched (case-insensitive, underscores stripped) against
// whatever the backend calls this conversation's feature — its enum name
// most likely comes through as something like "ROADMAP_ASSISTANT",
// "Roadmap_assistant", "CODING_REVIEW", etc. Order doesn't matter; each
// featureKey just needs a substring that can't collide with another
// feature's name.
const FEATURE_TYPE_HINTS = {
  askAnything: ["askanything", "ask_anything"],
  roadmap: ["roadmap"],
  interview: ["interview"],
  projects: ["project"],
  codingReview: ["codingreview", "codereview", "coding"],
  apiReview: ["apireview", "api"],
  linkedin: ["linkedin", "profilesummary", "profile"],
};

// Second-tier signal, used only when the backend's own feature-type field
// (above) is absent for a conversation: keywords matched against the
// conversation's own first message text (`userPrompt`, from GET
// /api/v1/auths/conversation — see restoreConversation's caller). This is
// content-based, not position-based, so it can't be fooled by conversations
// arriving in a different order than they were created — unlike the old
// "sort by id and zip against open slots" guess this replaces (see the
// header comment below for why that guess was actively unsafe).
const PROMPT_KEYWORD_HINTS = {
  roadmap: ["roadmap"],
  interview: ["interview", "mock question", "mock interview"],
  projects: ["project idea", "project suggestion", "suggest project", "portfolio project"],
  codingReview: ["code review", "review this code", "review my code", "controller", "review.*code"],
  apiReview: ["api review", "rest api", "api design", "endpoint", "restful"],
  linkedin: ["linkedin"],
};

function normalizeFeatureType(raw) {
  if (!raw || typeof raw !== "string") return null;
  return raw.toLowerCase().replace(/[_\s-]+/g, "");
}

/**
 * Reads whichever field the backend actually used for this conversation's
 * feature — the exact key isn't confirmed (see the header comment below),
 * so every plausible spelling is checked defensively — and matches it
 * against a known feature via FEATURE_TYPE_HINTS. Returns null if the
 * conversation carries nothing recognizable, so the caller can fall back
 * to the old position-based guess for just that record.
 */
function matchFeatureType(conversation) {
  const raw =
    conversation?.featureType ?? conversation?.feature_type ?? conversation?.type ?? conversation?.feature ?? null;
  const normalized = normalizeFeatureType(raw);
  if (!normalized) return null;
  for (const feature of RESTORABLE_FEATURES) {
    const hints = FEATURE_TYPE_HINTS[feature.key] || [];
    if (hints.some((hint) => normalized.includes(hint))) return feature.key;
  }
  return null;
}

/**
 * Second-tier match: does this conversation's own first message text look
 * like it belongs to one (and only one) feature? Returns null on no match
 * OR on an ambiguous match (more than one feature's keywords hit) — an
 * ambiguous guess is exactly as unsafe as the position-based one this
 * replaces, so it's treated the same as no match at all.
 */
function matchPromptKeywords(conversation) {
  const prompt = typeof conversation?.userPrompt === "string" ? conversation.userPrompt.toLowerCase() : "";
  if (!prompt) return null;
  const hits = RESTORABLE_FEATURES.filter((feature) =>
    (PROMPT_KEYWORD_HINTS[feature.key] || []).some((hint) => prompt.includes(hint))
  );
  return hits.length === 1 ? hits[0].key : null;
}

/**
 * Deterministically pairs this account's backend conversations
 * (GET /api/v1/auths/conversation) with this app's chat features.
 *
 * PREFERRED PATH — CONFIRMED: the backend's ConversationDTO now includes
 * `feature_type` (see ConversationServiceImpl#getConversationByUser /
 * ConversationDTO#feature_type on the backend), so this is the primary,
 * reliable signal — not a guess. matchFeatureType reads it (along with a
 * few alternate castings, in case that ever changes) and matches it
 * against FEATURE_TYPE_HINTS. This is what runs in the normal case now.
 *
 * If a conversation is still landing under the wrong feature (or under no
 * feature at all) after this, it means the *value* the backend puts in
 * feature_type for that row doesn't contain any of the substrings in
 * FEATURE_TYPE_HINTS below — open the Network tab on
 * GET /api/v1/auths/conversation, check the literal feature_type string
 * for that conversation, and add it to the relevant feature's hint list.
 * That's a one-line data fix here, not a frontend architecture problem.
 *
 * SECOND TIER — for any conversation with no feature-type field at all,
 * match its own first message (`userPrompt`) against PROMPT_KEYWORD_HINTS.
 * This is still a real, content-based signal — not a guess.
 *
 * LAST RESORT — anything still unmatched after both tiers is genuinely
 * unidentifiable from the frontend alone. Previously this fell back to
 * sorting the leftovers by id and zipping them against whichever feature
 * slots were still open — i.e. a pure guess with no relationship to which
 * conversation actually belongs to which feature. That guess is exactly
 * what was producing the reported bug (one feature's conversation showing
 * up under a completely different one): with two untagged conversations
 * and two open slots, that code assigned them in sorted-id order with no
 * actual correlation to their real feature. It's removed. The only
 * remaining auto-assignment is the unambiguous case — exactly one
 * unmatched conversation and exactly one open feature slot, where there's
 * no other candidate it could be. Anything more ambiguous than that is
 * left unassigned rather than guessed at; that feature's page will start
 * a fresh conversation instead of risking someone else's — or another
 * feature's — history appearing in the wrong place.
 *
 * When more than one conversation matches the same feature (exactly the
 * duplicate-row situation the DB screenshot shows), the most recently
 * updated/created one wins if the record carries `updatedAt`/`createdAt`;
 * otherwise the last one returned by the backend is used as a deterministic
 * (if unconfirmed) proxy for "most recent".
 */
export function computeRestoreAssignments(backendConversations) {
  const list = (backendConversations || []).filter((c) => c?.id);
  const assignments = {};
  const unmatched = [];

  const claim = (featureKey, conversation) => {
    const current = assignments[featureKey];
    if (!current) {
      assignments[featureKey] = conversation;
      return;
    }
    const currentStamp = current.updatedAt || current.createdAt || null;
    const nextStamp = conversation.updatedAt || conversation.createdAt || null;
    if (currentStamp && nextStamp) {
      if (new Date(nextStamp) >= new Date(currentStamp)) assignments[featureKey] = conversation;
    } else {
      // No timestamp to compare — prefer whichever came later in the
      // backend's own response order.
      assignments[featureKey] = conversation;
    }
  };

  const stillUnmatched = [];
  for (const conversation of list) {
    const featureKey = matchFeatureType(conversation);
    if (featureKey) {
      claim(featureKey, conversation);
    } else {
      if (import.meta.env.DEV && (conversation?.feature_type ?? conversation?.featureType)) {
        // The backend sent a feature_type but it didn't match any known
        // hint — most likely FEATURE_TYPE_HINTS just doesn't have this
        // exact enum spelling yet. Logged so it's easy to spot in dev
        // instead of silently falling through to prompt-keyword guessing.
        console.warn(
          `[restoreAssignment] Unrecognized feature_type "${conversation.feature_type ?? conversation.featureType}" ` +
            `on conversation ${conversation.id} — add it to FEATURE_TYPE_HINTS in restoreAssignment.js.`
        );
      }
      stillUnmatched.push(conversation);
    }
  }

  for (const conversation of stillUnmatched) {
    const featureKey = matchPromptKeywords(conversation);
    if (featureKey) {
      claim(featureKey, conversation);
    } else {
      unmatched.push(conversation);
    }
  }

  // Unambiguous last resort only: exactly one leftover conversation and
  // exactly one still-open feature slot.
  const openFeatures = RESTORABLE_FEATURES.filter((f) => !assignments[f.key]);
  if (unmatched.length === 1 && openFeatures.length === 1) {
    assignments[openFeatures[0].key] = unmatched[0];
  }

  return assignments;
}
