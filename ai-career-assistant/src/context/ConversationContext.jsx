import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";

// Chat is no longer cached in localStorage at all (see loadFromStorage /
// purgeOldStorageKeys below) — this prefix only exists so any leftover
// "aica.conversations.*" key from an earlier version of the app gets
// cleaned out of the browser. Nothing server-side is touched by this —
// the backend's conversation records and ChatMemory are untouched; only
// stale local cache from before this change is removed.
const OLD_STORAGE_KEY_PREFIX = "aica.conversations.";
const ConversationContext = createContext(null);

/**
 * Each AI feature can now hold MULTIPLE conversations (not just one) —
 * `byFeature[featureKey]` is `{ activeKey, conversations: { [key]: conv } }`.
 * `activeKey` says which of that feature's conversations is currently on
 * screen; `conversations` is a map keyed by a frontend-only `key` (a UUID
 * generated once, when the entry is created) so list rendering and lookups
 * never depend on the backend id existing yet.
 *
 * conversationId (the `id` field on a conversation record) is still owned
 * entirely by the backend — the frontend never generates one. A brand-new
 * conversation starts with id: null; the first request sent for it carries
 * id: null, the backend creates the conversation and returns its real id,
 * and reconcileConversationId stores it. The frontend's own `key` never
 * changes when this happens — it's a stable local handle, separate from
 * the backend id, which is what makes switching between conversations (and
 * restoring one from the backend) simple: nothing has to be renamed.
 *
 * CROSS-BROWSER RESTORATION: GET /api/v1/auths/conversation now returns
 * the authenticated user's conversations as { id, userPrompt, feature_type }
 * — feature_type is what actually decides which feature a restored
 * conversation belongs to (see utils/restoreAssignment.js, called from
 * FeaturePage). This function itself stays feature-agnostic on purpose —
 * it just attaches whatever (featureKey, backendId) pair its caller
 * already resolved — but the caller no longer has to guess that pairing
 * blind; restoreAssignment.js resolves it from feature_type first, and
 * only falls back to prompt-keyword matching for rows where feature_type
 * is missing or unrecognized.
 *
 * SOURCE OF TRUTH: `stateRef` (a plain mutable ref), not the `byFeature`
 * useState value. Every mutator below writes to stateRef synchronously
 * FIRST, then calls setByFeature to schedule the re-render UI consumers
 * need. Every read used to build an outgoing request reads from stateRef,
 * never from a setState updater's closure — see the v4 header comment
 * (preserved in git history) for why that distinction matters: React only
 * synchronously resolves the FIRST functional-updater dispatch in a given
 * tick, so a second read in the same handler could otherwise see stale
 * data.
 */
// Chat state is no longer persisted to localStorage — every feature's
// conversations live in memory only for the current tab session, and a
// refresh relies entirely on the backend (GET /api/v1/auths/conversation +
// restoreConversation) to bring anything back. purgeOldStorageKeys() still
// runs once on load purely to clean up any leftover "aica.conversations.*"
// keys from before this change; it writes nothing new.
function purgeOldStorageKeys() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(OLD_STORAGE_KEY_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // localStorage unavailable — nothing to purge, nothing to fail on
  }
}

function loadFromStorage() {
  purgeOldStorageKeys();
  return {};
}

function deriveTitle(content) {
  if (!content) return "New conversation";
  const trimmed = content.trim().replace(/\s+/g, " ");
  return trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed;
}

function makeConversation(featureKey, overrides = {}) {
  const now = Date.now();
  return {
    key: uuidv4(),
    id: null,
    featureKey,
    title: "New conversation",
    titleSource: "default", // "default" | "pending" | "derived" | "ai" | "manual"
    titleStatus: "idle", // "idle" | "generating" | "done" | "error"
    createdAt: now,
    updatedAt: now,
    messages: [],
    restored: false,
    ...overrides,
  };
}

export function ConversationProvider({ children }) {
  const initial = useMemo(loadFromStorage, []);
  const [byFeature, setByFeature] = useState(initial);

  // The synchronous source of truth. Always kept in lockstep with
  // byFeature — every mutator updates stateRef.current and setByFeature
  // together, from the same computed next-state object, so they can never
  // drift apart.
  const stateRef = useRef(initial);

  const commit = useCallback((next) => {
    stateRef.current = next;
    setByFeature(next);
  }, []);

  /**
   * Ensures the feature has at least one conversation and an active one,
   * creating a fresh (id: null) conversation only if the feature has never
   * been used before. No-op otherwise. Returns the active key.
   */
  const ensureConversation = useCallback(
    (featureKey) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (featureState?.activeKey && featureState.conversations[featureState.activeKey]) {
        return featureState.activeKey;
      }
      const conv = makeConversation(featureKey);
      const nextFeatureState = {
        activeKey: conv.key,
        conversations: { ...(featureState?.conversations || {}), [conv.key]: conv },
      };
      commit({ ...current, [featureKey]: nextFeatureState });
      return conv.key;
    },
    [commit]
  );

  /** Explicit "New" action — always creates a fresh conversation and makes it active. */
  const startNewConversation = useCallback(
    (featureKey) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      const conv = makeConversation(featureKey);
      const nextFeatureState = {
        activeKey: conv.key,
        conversations: { ...(featureState?.conversations || {}), [conv.key]: conv },
      };
      commit({ ...current, [featureKey]: nextFeatureState });
      return conv.key;
    },
    [commit]
  );

  /** Switches which of the feature's existing conversations is active. No-op if the key doesn't exist. */
  const switchConversation = useCallback(
    (featureKey, key) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState?.conversations[key]) return;
      commit({ ...current, [featureKey]: { ...featureState, activeKey: key } });
    },
    [commit]
  );

  /**
   * Attaches a backend conversation id (from GET /api/v1/auths/conversation)
   * to this feature and makes it active. If this exact id is already known
   * under this feature (e.g. picked once already, or reconciled from a live
   * request), this just switches to it — it never duplicates an entry for
   * the same id. The frontend never invents the id itself; it only ever
   * relays one the backend already returned.
   */
  const restoreConversation = useCallback(
    (featureKey, backendId, hintTitle) => {
      if (!backendId) return null;
      const current = stateRef.current;
      const featureState = current[featureKey] || { activeKey: null, conversations: {} };
      const existing = Object.values(featureState.conversations).find((c) => c.id === backendId);
      if (existing) {
        if (featureState.activeKey !== existing.key) {
          commit({ ...current, [featureKey]: { ...featureState, activeKey: existing.key } });
        }
        return existing.key;
      }
      const conv = makeConversation(featureKey, {
        id: backendId,
        // Never show the raw conversationId as a title. If the backend's
        // GET /auths/conversation happened to include userPrompt, use a
        // truncated version of it immediately; otherwise show a neutral
        // placeholder — hydrateMessages (below) fills in a real title
        // derived from the conversation's actual first message the
        // moment GET /conversations/{id}/messages resolves, which is
        // reliable even when userPrompt on the list endpoint is empty
        // (see authApi.js: "not guaranteed to be populated").
        title: hintTitle ? deriveTitle(hintTitle) : "Loading conversation…",
        titleSource: hintTitle ? "derived" : "pending",
        restored: true,
      });
      const nextFeatureState = {
        activeKey: conv.key,
        conversations: { ...featureState.conversations, [conv.key]: conv },
      };
      commit({ ...current, [featureKey]: nextFeatureState });
      return conv.key;
    },
    [commit]
  );

  /**
   * Synchronous read of a conversation id, straight from stateRef — never
   * from React state/closures. Defaults to the active conversation, but a
   * caller can pass the specific key it captured at request-fire time
   * (see ConversationHistoryBar / FeaturePage) so a response can never be
   * misattributed to whatever conversation happens to be active by the
   * time it arrives.
   */
  const getConversationId = useCallback((featureKey, key) => {
    const featureState = stateRef.current[featureKey];
    if (!featureState) return null;
    const k = key ?? featureState.activeKey;
    return featureState.conversations[k]?.id ?? null;
  }, []);

  const getActiveKey = useCallback((featureKey) => stateRef.current[featureKey]?.activeKey ?? null, []);

  const appendMessage = useCallback(
    (featureKey, message, key) => {
      const id = uuidv4();
      const timestamp = Date.now();
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return id;
      const k = key ?? featureState.activeKey;
      const existing = featureState.conversations[k];
      if (!existing) return id;
      // serverId: the real backend ConversationMessage id, filled in later
      // if/when it becomes available (see hydrateMessages' comment) —
      // never invented here. liked: local optimistic state for LikeButton.
      const nextMessages = [...existing.messages, { id, timestamp, serverId: null, liked: false, ...message }];
      const isFirstUserMsg = existing.messages.length === 0 && message.role === "user";
      // Only fall back to a locally-derived title (truncated first prompt)
      // when nothing better exists yet. Once the AI title-generation API
      // has returned a title, or the user has manually renamed the chat,
      // this must never be overwritten by a later message.
      const shouldDeriveTitle =
        isFirstUserMsg && (existing.titleSource === "default" || existing.titleSource === "pending");
      const updatedConv = {
        ...existing,
        messages: nextMessages,
        updatedAt: Date.now(),
        title: shouldDeriveTitle ? deriveTitle(message.content) : existing.title,
        titleSource: shouldDeriveTitle ? "derived" : existing.titleSource,
      };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [k]: updatedConv } },
      });
      return id;
    },
    [commit]
  );

  const updateMessage = useCallback(
    (featureKey, messageId, patch, key) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const k = key ?? featureState.activeKey;
      const existing = featureState.conversations[k];
      if (!existing) return;
      const updatedConv = {
        ...existing,
        messages: existing.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
        updatedAt: Date.now(),
      };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [k]: updatedConv } },
      });
    },
    [commit]
  );

  /**
   * Stores the conversation id the backend assigned. This is the id read
   * directly off the SSE stream's `{ conversationId, content }` events
   * (see api/httpClient's apiPostJsonStream, which resolves to
   * `{ data, conversationId }` precisely so this never has to go looking
   * for an `id` field on the assembled DTO — the DTO never carries one).
   * The frontend-only `key` for this conversation never changes; only
   * its `id` moves from null to the backend's real id (or, if the
   * backend ever echoes back a *different* id than one already stored,
   * we still adopt it — backend is the source of truth — but log it,
   * since that would mean something upstream regenerated the
   * conversation unexpectedly).
   *
   * Safe to call more than once with the same id for the same
   * conversation (e.g. once early from onConversationId, again after
   * the stream finishes) — it's a no-op once the id already matches.
   */
  const reconcileConversationId = useCallback(
    (featureKey, backendId, key) => {
      if (backendId == null) return;
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const k = key ?? featureState.activeKey;
      const existing = featureState.conversations[k];
      if (!existing || existing.id === backendId) return;
      if (existing.id != null) {
        console.warn(
          `[ConversationContext] Backend returned a different conversation id for "${featureKey}" ` +
            `(had ${existing.id}, got ${backendId}). Adopting the backend's id.`
        );
      }
      const updatedConv = { ...existing, id: backendId };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [k]: updatedConv } },
      });
    },
    [commit]
  );

  /**
   * Fills in `serverId` (the real backend ConversationMessage.id, now that
   * ConversationMessageDTO carries one) on messages sent LIVE this session.
   * hydrateMessages already attaches it for anything restored via
   * GET /conversations/{id}/messages, since that response includes it
   * directly — but the SSE stream itself never has, and still doesn't,
   * carry a per-message id (only `{ conversationId, content }` per event),
   * so a message the user just sent has no serverId the moment it finishes
   * streaming. This is the reconciliation step for that gap: called once
   * right after a response completes, using the SAME existing history
   * endpoint (no new endpoint, no SSE change) to fetch this conversation's
   * persisted messages and align them back onto local state by position —
   * both lists are in the same chronological order, so a straightforward
   * index match from the end (most recent messages first) is safe here for
   * a single-user, sequential conversation. Only patches messages that
   * don't already have a serverId; never overwrites one that's already
   * set, and never touches content/role/timestamp — those stay exactly
   * what streamed in.
   */
  const reconcileMessageIds = useCallback(
    (featureKey, backendMessages, key) => {
      if (!Array.isArray(backendMessages) || backendMessages.length === 0) return;
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const k = key ?? featureState.activeKey;
      const existing = featureState.conversations[k];
      if (!existing || existing.messages.length === 0) return;

      // Align from the end: the last N local messages correspond to the
      // last N backend messages, where N = min(local length, backend
      // length). This keeps the match correct even if the local list has
      // a slightly different length (e.g. an earlier error/regenerate).
      const localMessages = existing.messages;
      const offset = backendMessages.length - localMessages.length;
      let changed = false;
      const nextMessages = localMessages.map((m, i) => {
        if (m.serverId != null) return m;
        const backendIndex = i + offset;
        const match = backendMessages[backendIndex];
        if (!match?.id) return m;
        changed = true;
        return { ...m, serverId: match.id };
      });
      if (!changed) return;

      const updatedConv = { ...existing, messages: nextMessages };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [k]: updatedConv } },
      });
    },
    [commit]
  );

  /**
   * Removes one conversation from a feature (key required), or — if key is
   * omitted — clears the whole feature back to empty (legacy full reset).
   * Only ever touches this browser's local cache; never calls the backend.
   */
  const clearConversation = useCallback(
    (featureKey, key) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      if (!key) {
        const next = { ...current };
        delete next[featureKey];
        commit(next);
        return;
      }
      const conversations = { ...featureState.conversations };
      delete conversations[key];
      let activeKey = featureState.activeKey;
      if (activeKey === key) {
        const remaining = Object.values(conversations).sort((a, b) => b.updatedAt - a.updatedAt);
        activeKey = remaining[0]?.key ?? null;
      }
      commit({ ...current, [featureKey]: { activeKey, conversations } });
    },
    [commit]
  );

  const getConversation = useCallback(
    (featureKey, key) => {
      const featureState = byFeature[featureKey];
      if (!featureState) return undefined;
      const k = key ?? featureState.activeKey;
      return featureState.conversations[k];
    },
    [byFeature]
  );

  /**
   * Replaces this conversation's local messages with the persisted
   * ConversationMessageDTO[] from GET /conversations/{id}/messages —
   * { role, content, createdAt } exactly, per the backend contract. Only
   * applied when the local conversation has no messages yet, so this can
   * never clobber an in-progress local chat (e.g. a request already sent
   * on this same conversation before the fetch resolved).
   *
   * Every assistant message's `content` is plain Markdown/prose — every
   * system prompt on the backend explicitly forbids JSON/DTO output — so
   * a historical message needs nothing rebuilt beyond what's already
   * persisted; MessageBubble renders `content` as Markdown for both a
   * live response and a restored one, identically. This also derives
   * the conversation's title when restoreConversation couldn't get one
   * from the list endpoint's optional userPrompt field, using the real
   * first user message instead, which is always present once history
   * loads.
   */
  const hydrateMessages = useCallback(
    (featureKey, key, backendMessages) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const existing = featureState.conversations[key];
      if (!existing || existing.messages.length > 0) return;
      const messages = (backendMessages || []).map((m) => {
        const role = (m.role || "").toLowerCase() === "user" ? "user" : "assistant";
        const timestamp = m.createdAt ? new Date(m.createdAt).getTime() : Date.now();
        // `serverId`/`liked`: forward-compatible only. The current history
        // DTO is { role, content, createdAt } — no per-message id or like
        // state — so these stay null/false for every restored message
        // today; see MessageBubble/LikeButton for how that's handled. If
        // the backend ever adds an id (or a liked flag) here, it starts
        // flowing through automatically with no other change needed.
        return {
          id: uuidv4(),
          role,
          content: m.content,
          status: "success",
          timestamp,
          serverId: m.id ?? null,
          liked: m.liked ?? false,
        };
      });

      let title = existing.title;
      let titleSource = existing.titleSource;
      if (titleSource === "default" || titleSource === "pending") {
        const firstUserMessage = messages.find((m) => m.role === "user" && m.content);
        if (firstUserMessage) {
          title = deriveTitle(firstUserMessage.content);
          titleSource = "derived";
        } else if (titleSource === "pending") {
          title = "New conversation";
          titleSource = "default";
        }
      }

      const updatedConv = { ...existing, messages, title, titleSource };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [key]: updatedConv } },
      });
    },
    [commit]
  );

  /**
   * Stores the ConversationSummaryDTO — { conversationId, summary,
   * updatedAt } exactly — returned by GET/POST/PUT summary endpoints on
   * this conversation, so the UI can render it without re-fetching.
   */
  const setSummary = useCallback(
    (featureKey, key, summaryDTO) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const existing = featureState.conversations[key];
      if (!existing) return;
      const updatedConv = { ...existing, summary: summaryDTO };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [key]: updatedConv } },
      });
    },
    [commit]
  );

  /**
   * Sets the title shown in the chat header. `source` records where it
   * came from ("ai" for the backend title-generation API, "manual" for a
   * user rename) so appendMessage's local-fallback derivation never
   * clobbers it afterwards.
   */
  const setTitle = useCallback(
    (featureKey, key, title, source = "ai") => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const existing = featureState.conversations[key];
      if (!existing) return;
      const updatedConv = { ...existing, title, titleSource: source, titleStatus: "done" };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [key]: updatedConv } },
      });
    },
    [commit]
  );

  /** Tracks whether the title-generation API call is in flight, for the header animation. */
  const setTitleStatus = useCallback(
    (featureKey, key, titleStatus) => {
      const current = stateRef.current;
      const featureState = current[featureKey];
      if (!featureState) return;
      const existing = featureState.conversations[key];
      if (!existing) return;
      const updatedConv = { ...existing, titleStatus };
      commit({
        ...current,
        [featureKey]: { ...featureState, conversations: { ...featureState.conversations, [key]: updatedConv } },
      });
    },
    [commit]
  );

  const listConversationsForFeature = useCallback(
    (featureKey) => {
      const featureState = byFeature[featureKey];
      if (!featureState) return [];
      return Object.values(featureState.conversations)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((c) => ({
          key: c.key,
          id: c.id,
          title: c.title,
          updatedAt: c.updatedAt,
          messageCount: c.messages.length,
          restored: c.restored,
        }));
    },
    [byFeature]
  );

  /** Every backend conversation id already attached to some feature on this browser. */
  const getClaimedBackendIds = useCallback(() => {
    const ids = new Set();
    Object.values(byFeature).forEach((featureState) => {
      Object.values(featureState.conversations).forEach((c) => {
        if (c.id) ids.add(c.id);
      });
    });
    return ids;
  }, [byFeature]);

  const listRecent = useCallback(
    (limit = 5) => {
      const all = [];
      Object.values(byFeature).forEach((featureState) => {
        Object.values(featureState.conversations).forEach((c) => {
          if (c.messages.length > 0) all.push(c);
        });
      });
      return all.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
    },
    [byFeature]
  );

  const value = useMemo(
    () => ({
      ensureConversation,
      startNewConversation,
      switchConversation,
      restoreConversation,
      getConversationId,
      getActiveKey,
      appendMessage,
      updateMessage,
      reconcileConversationId,
      reconcileMessageIds,
      clearConversation,
      getConversation,
      listConversationsForFeature,
      getClaimedBackendIds,
      listRecent,
      hydrateMessages,
      setSummary,
      setTitle,
      setTitleStatus,
    }),
    [
      ensureConversation,
      startNewConversation,
      switchConversation,
      restoreConversation,
      getConversationId,
      getActiveKey,
      appendMessage,
      updateMessage,
      reconcileConversationId,
      reconcileMessageIds,
      clearConversation,
      getConversation,
      listConversationsForFeature,
      getClaimedBackendIds,
      listRecent,
      hydrateMessages,
      setSummary,
      setTitle,
      setTitleStatus,
    ]
  );

  return <ConversationContext.Provider value={value}>{children}</ConversationContext.Provider>;
}

export function useConversations() {
  const ctx = useContext(ConversationContext);
  if (!ctx) throw new Error("useConversations must be used within a ConversationProvider");
  return ctx;
}
