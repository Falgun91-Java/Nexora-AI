import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { FEATURES } from "../utils/features";
import { FEATURE_API } from "../api/dispatch";
import { ApiError } from "../api/httpClient";
import { generateConversationTitle } from "../api/titleApi";
import { useConversations } from "../context/ConversationContext";
import { useAuth } from "../context/AuthContext";
import { fetchConversationMessages, createConversationMessages, fetchConversationSummary, createConversationSummary, updateConversationSummary } from "../api/conversationApi";
import { computeRestoreAssignments } from "../utils/restoreAssignment";
import { unwrapStreamedText } from "../utils/streamParser";
import { EXAMPLE_PROMPTS } from "../utils/examplePrompts";
import MessageBubble from "../components/chat/MessageBubble";
import PromptComposer from "../components/chat/PromptComposer";
import ConversationTitle from "../components/chat/ConversationTitle";
import SuggestionChips from "../components/chat/SuggestionChips";
import ScrollToLatestButton from "../components/chat/ScrollToLatestButton";
import EmptyState from "../components/ui/EmptyState";
import { useToast } from "../components/ui/Toast";

export default function FeaturePage({ featureKey }) {
  const feature = FEATURES[featureKey];
  const {
    ensureConversation,
    getConversationId,
    appendMessage,
    updateMessage,
    reconcileConversationId,
    reconcileMessageIds,
    getConversation,
    restoreConversation,
    hydrateMessages,
    setSummary,
    setTitle,
    setTitleStatus,
  } = useConversations();
  const { conversations: backendConversations, conversationsStatus } = useAuth();
  const { push } = useToast();

  // This feature works with exactly one conversation — no "New chat" /
  // history switcher, per the single-conversation requirement. Reading it
  // straight from context (rather than mirroring into local state) means
  // it can never drift.
  const conversation = getConversation(featureKey);
  const scrollRef = useRef(null);
  const abortRef = useRef(null);
  const autoRestoreAttempted = useRef(false);

  // Cross-browser/cross-device restore, and refresh-safe: GET
  // /api/v1/auths/conversation is untagged by feature (see
  // ConversationContext's header comment), so the mapping from backend
  // conversation -> feature has to be guessed. That guess must be
  // identical every time — same browser after a refresh, a different
  // browser, a different device — so it's computed as a pure function of
  // backendConversations alone (see computeRestoreAssignments) instead of
  // depending on which page happens to mount/claim first in a given
  // session.
  useEffect(() => {
    if (autoRestoreAttempted.current) return;

    if (conversation) {
      // Already has messages loaded (cached from an earlier visit this
      // session) — render immediately, no request. Same for a brand-new
      // local conversation that was never sent (id: null) — there is
      // nothing on the backend to fetch yet.
      if (conversation.messages.length > 0 || !conversation.id) {
        autoRestoreAttempted.current = true;
        return;
      }
      // A local entry exists AND it's already linked to a real backend
      // conversationId, but it has zero messages — this only happens when
      // an earlier restore attempt (this session) called restoreConversation
      // successfully but its follow-up fetchConversationMessages call
      // failed (dropped connection, cold backend, etc.) before hydrating
      // any messages. Previously this branch fell through to the early
      // `return` above and NEVER retried for the rest of the tab's
      // session — switching away and back to this feature kept showing an
      // empty chat, and only a full browser refresh (which wipes this
      // in-memory context entirely) recovered it. Instead, retry the
      // fetch directly against the id we already have — same existing
      // history API, no new endpoint, no full reload.
      autoRestoreAttempted.current = true;
      const { id, key } = conversation;
      fetchConversationSummary(id)
        .then((summaryDTO) => {
          if (summaryDTO) setSummary(featureKey, key, summaryDTO);
        })
        .catch(() => {});
      fetchConversationMessages(id)
        .then((messages) => hydrateMessages(featureKey, key, messages))
        .catch(() => {});
      return;
    }
    // "idle" means AuthContext hasn't even started GET /api/v1/auths/conversation
    // yet — on first mount this effect can run before that fetch has been
    // kicked off (child effects fire before the AuthProvider ancestor's own
    // effect), so treating idle the same as "checked, found nothing" would
    // permanently skip restoration for this page. Wait for a decisive
    // "loading" -> "success"/"error" transition before giving up.
    if (conversationsStatus === "idle" || conversationsStatus === "loading") return;
    autoRestoreAttempted.current = true;
    const assignments = computeRestoreAssignments(backendConversations);
    const candidate = assignments[featureKey];
    if (!candidate?.id) return;
    const key = restoreConversation(featureKey, candidate.id, candidate.userPrompt);
    if (!key) return;
    // Hydrate any existing summary too — not just messages — so syncSummary
    // (below) already knows a summary exists for this conversation the
    // moment the user sends their next message after a refresh/cross-device
    // restore. Without this, existingSummary would be undefined here even
    // though the backend already has a summary row for this conversationId,
    // and the very next syncSummary call would wrongly hit the create
    // endpoint (POST) instead of update (PUT) — a duplicate-key 400, since
    // the backend enforces one summary per conversationId. Best-effort: a
    // conversation with no summary yet (never reached the threshold) is
    // expected to 404/fail here, and that's fine — silently ignored.
    fetchConversationSummary(candidate.id)
      .then((summaryDTO) => {
        if (summaryDTO) setSummary(featureKey, key, summaryDTO);
      })
      .catch(() => {});
    fetchConversationMessages(candidate.id)
      .then((messages) => {
        hydrateMessages(featureKey, key, messages);
        return messages;
      })
      .then((messages) => {
        // The backend has no per-conversation "get saved title" endpoint —
        // the only title source it exposes is POST /written-conversation-name,
        // which (re)generates a title from a prompt. To make the exact same
        // title reappear after a refresh, call that SAME existing API again
        // using this conversation's original first message as the prompt.
        // This is a silent restore, not a fresh generation: titleStatus is
        // never set to "generating", so the header never shows the
        // AI-writing animation for it — it only ever plays on a live,
        // in-conversation title generation (see maybeGenerateTitle below).
        const seedPrompt =
          candidate.userPrompt || (messages || []).find((m) => (m.role || "").toLowerCase() === "user")?.content;
        if (!seedPrompt) return;
        generateConversationTitle(seedPrompt)
          .then((title) => setTitle(featureKey, key, title, "ai"))
          .catch(() => {
            // Title API failed on restore — keep whatever fallback title
            // hydrateMessages/restoreConversation already produced; never
            // block or error the visible chat over this.
          });
      })
      .catch(() => {});
  }, [
    conversationsStatus,
    backendConversations,
    conversation,
    featureKey,
    restoreConversation,
    hydrateMessages,
    setTitle,
    setSummary,
  ]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation?.messages?.length, conversation?.key]);

  const isGenerating = conversation
    ? conversation.messages[conversation.messages.length - 1]?.status === "loading"
    : false;

  // Keeps the backend's ChatMemory-driven summary current after every
  // exchange. This is purely internal application state — its result is
  // stored via setSummary but deliberately never rendered anywhere in
  // this UI, per the single-conversation/hidden-summary requirement.
  //
  // ConversationSummaryDTO: { id, conversationId, summary, updatedAt }.
  // `id` is the summary row's own primary key and is what PUT
  // /conversations/{summaryId} expects; conversationId is a separate
  // value used only for the initial POST /conversations/{conversationId}.
  // Do not conflate the two — swapping them is what previously caused
  // "Duplicate entry" 400s (calling PUT with a conversationId, or
  // checking the wrong field to decide create-vs-update).
  const syncSummary = async (featureKeyArg, targetKey, conversationId, existingSummary) => {
    if (!conversationId) return;
    try {
      const summaryDTO = existingSummary?.id
        ? await updateConversationSummary(existingSummary.id)
        : await createConversationSummary(conversationId);
      setSummary(featureKeyArg, targetKey, summaryDTO);
    } catch {
      // Summary sync is best-effort background state — a failure here
      // must never surface to the user or block the visible chat.
    }
  };

  // `targetKey` is captured at the moment a request is fired, not read
  // again later — so if another response lands on this conversation
  // while this request is still in flight, results can't cross-contaminate.
  const runRequest = async (prompt, conversationId, targetKey) => {
    const placeholderId = appendMessage(featureKey, { role: "assistant", status: "loading", content: "" }, targetKey);

    const controller = new AbortController();
    abortRef.current = controller;

    // The backend streams these responses in chunks (see api/httpClient's
    // apiPostJsonStream) as real SSE frames, and every system prompt
    // returns plain Markdown/prose (never JSON/DTO formatting) — so the
    // live preview is just the concatenated text so far, rendered as
    // Markdown by MessageBubble/MarkdownMessage while status is still
    // "loading". Batched to one state update per animation frame so a
    // burst of tiny network chunks can never cause more re-renders than
    // the screen can show.
    let rafId = null;
    let latestPreview = "";
    const flushPreview = () => {
      rafId = null;
      updateMessage(featureKey, placeholderId, { content: latestPreview }, targetKey);
    };
    const onChunk = (rawBuffer) => {
      latestPreview = unwrapStreamedText(rawBuffer);
      if (rafId == null) rafId = requestAnimationFrame(flushPreview);
    };
    // Fires the instant the backend's conversationId is known — for a
    // brand-new conversation that's on the very first SSE event, long
    // before the stream (and this whole request) finishes. Registering
    // it this early is what makes every later message in this
    // conversation carry the real id instead of null.
    const onConversationId = (id) => reconcileConversationId(featureKey, id, targetKey);

    try {
      const apiFn = FEATURE_API[featureKey];
      const { data, conversationId: resultConversationId } = await apiFn(conversationId, prompt, {
        signal: controller.signal,
        onChunk,
        onConversationId,
      });
      if (rafId != null) cancelAnimationFrame(rafId);
      // No-op if onConversationId above already stored this same id —
      // this is just a safety net for the (unsupported-stream) fallback
      // path in apiPostJsonStream, which only reports the id here.
      reconcileConversationId(featureKey, resultConversationId, targetKey);
      // `data` here is the final Markdown/prose text (see httpClient's
      // apiPostJsonStream) — stored on `content` and rendered by
      // MessageBubble via MarkdownMessage, exactly like the in-progress
      // preview was, just no longer marked as streaming.
      updateMessage(featureKey, placeholderId, { status: "success", content: data }, targetKey);
      const resolvedId = resultConversationId ?? conversationId;
      const existingSummary = getConversation(featureKey, targetKey)?.summary;
      syncSummary(featureKey, targetKey, resolvedId, existingSummary);
      // The SSE stream never carries a per-message id (only
      // conversationId), so the message that just finished streaming has
      // no serverId yet — Like would stay disabled on it forever within
      // this session. These messages haven't been persisted/fetched yet
      // this session, so use the create/persist endpoint (not the restore
      // GET) to get them written to ConversationMessage and back with
      // real ids in one round trip, then align them onto local state.
      // Fire-and-forget: this must never block or error the visible response.
      if (resolvedId) {
        createConversationMessages(resolvedId)
          .then((messages) => reconcileMessageIds(featureKey, messages, targetKey))
          .catch(() => {});
      }
    } catch (err) {
      if (rafId != null) cancelAnimationFrame(rafId);
      const message = err instanceof ApiError ? err.message : "Network error. Please check your connection and try again.";
      // Preserve whatever text had already streamed in (`latestPreview`)
      // instead of wiping it — a dropped connection mid-stream must not
      // erase content the user already saw arriving (see MessageBubble's
      // error branch, which renders this alongside the retry banner).
      updateMessage(featureKey, placeholderId, { status: "error", error: message, content: latestPreview }, targetKey);
      if (!(err instanceof ApiError) || err.status !== 429) {
        push(message, "error");
      } else {
        push(message, "info");
      }
    }
  };

  // Calls the title-generation API — only for the very first user prompt of
  // a conversation. `wasEmpty` is decided by the caller BEFORE the user's
  // message is appended, so this never mistakenly fires again on message 2+.
  const maybeGenerateTitle = (prompt, targetKey, wasEmpty) => {
    if (!wasEmpty) return; // Title already exists (or is being generated) — do not call again.
    setTitleStatus(featureKey, targetKey, "generating");
    generateConversationTitle(prompt)
      .then((title) => setTitle(featureKey, targetKey, title, "ai"))
      .catch(() => setTitleStatus(featureKey, targetKey, "error"));
  };

  const handleSend = (prompt) => {
    // ensureConversation creates this feature's single conversation on
    // the very first message (id: null) and is a no-op otherwise.
    const targetKey = ensureConversation(featureKey);
    const conversationId = getConversationId(featureKey, targetKey);
    const wasEmpty = (getConversation(featureKey, targetKey)?.messages.length ?? 0) === 0;
    appendMessage(featureKey, { role: "user", content: prompt }, targetKey);
    runRequest(prompt, conversationId, targetKey);
    maybeGenerateTitle(prompt, targetKey, wasEmpty);
  };

  const lastUserPrompt = useMemo(() => {
    if (!conversation) return null;
    const userMsgs = conversation.messages.filter((m) => m.role === "user");
    return userMsgs[userMsgs.length - 1]?.content || null;
  }, [conversation]);

  const handleRetryOrRegenerate = () => {
    if (lastUserPrompt && conversation) runRequest(lastUserPrompt, getConversationId(featureKey, conversation.key), conversation.key);
  };

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const startEditingTitle = () => {
    if (!conversation) return;
    setTitleDraft(conversation.title || "");
    setIsEditingTitle(true);
  };

  const saveTitle = () => {
    const trimmed = titleDraft.trim();
    // Backend has no title-update endpoint today, so a manual rename is a
    // frontend-only display change — it never touches conversationId and
    // never creates a new conversation. If a rename endpoint is added
    // later, swap this for a real API call.
    if (trimmed && conversation) setTitle(featureKey, conversation.key, trimmed, "manual");
    setIsEditingTitle(false);
  };

  if (!feature) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-(--color-border) px-4 py-2.5 lg:px-6">
        {isEditingTitle ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTitle();
                if (e.key === "Escape") setIsEditingTitle(false);
              }}
              className="min-w-0 flex-1 rounded-md border border-(--color-border) bg-(--color-panel) px-2 py-1 text-sm font-medium text-(--color-text) outline-none focus:border-(--color-accent-1)"
            />
            <button onClick={saveTitle} aria-label="Save title" className="text-(--color-text-faint) hover:text-(--tone-success-text)">
              <Check size={16} />
            </button>
            <button onClick={() => setIsEditingTitle(false)} aria-label="Cancel" className="text-(--color-text-faint) hover:text-(--tone-danger-text)">
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="group flex min-w-0 flex-1 items-center gap-1.5">
            {conversation ? (
              <ConversationTitle conversation={conversation} onStartEdit={startEditingTitle} />
            ) : (
              <p className="text-xs font-medium text-(--color-text-faint)">&nbsp;</p>
            )}
          </div>
        )}
        <p className="shrink-0 text-xs font-medium text-(--color-text-faint)">
          {conversation?.restored ? "Restored from your account" : ""}
        </p>
      </div>

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} className="h-full overflow-y-auto px-4 py-6 lg:px-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {!conversation || conversation.messages.length === 0 ? (
              <EmptyState
                icon={feature.icon}
                title={feature.label}
                description={
                  conversation?.restored
                    ? "This conversation was restored from your account. Send a message to continue where you left off."
                    : feature.description
                }
                action={
                  !conversation?.restored && EXAMPLE_PROMPTS[featureKey] ? (
                    <SuggestionChips
                      prompts={EXAMPLE_PROMPTS[featureKey]}
                      onPick={handleSend}
                      disabled={isGenerating}
                    />
                  ) : null
                }
              />
            ) : (
              conversation.messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  featureKey={featureKey}
                  conversationKey={conversation.key}
                  isCode={feature.isCode}
                  onRetry={handleRetryOrRegenerate}
                  onRegenerate={handleRetryOrRegenerate}
                />
              ))
            )}
          </div>
        </div>
        <ScrollToLatestButton
          containerRef={scrollRef}
          watch={`${conversation?.key ?? ""}:${conversation?.messages?.length ?? 0}`}
        />
      </div>

      <div className="border-t border-(--color-border) px-4 py-4 lg:px-6">
        <div className="mx-auto max-w-3xl">
          <PromptComposer
            placeholder={feature.placeholder}
            onSubmit={handleSend}
            isCode={feature.isCode}
            disabled={isGenerating}
          />
          <p className="mt-2 text-center text-[11px] text-(--color-text-faint)">
            AI responses may be inaccurate. Verify important details.
          </p>
        </div>
      </div>
    </div>
  );
}
