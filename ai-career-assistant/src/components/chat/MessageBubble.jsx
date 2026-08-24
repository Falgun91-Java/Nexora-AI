import { Copy, Check, AlertCircle, RotateCcw, AlertTriangle, Share2 } from "lucide-react";
import { useState } from "react";
import Button from "../ui/Button";
import ThinkingIndicator from "../ui/ThinkingIndicator";
import MarkdownMessage from "./MarkdownMessage";
import SectionedMarkdown from "./SectionedMarkdown";
import NexoraAvatar from "./NexoraAvatar";
import Avatar from "../ui/Avatar";
import LikeButton from "./LikeButton";
import { useAuth } from "../../context/AuthContext";
import { useConversations } from "../../context/ConversationContext";
import { useToast } from "../ui/Toast";
import { copyTextToClipboard } from "../../utils/clipboard";
import { normalizeLegacyContent } from "../../utils/legacyContent";

function formatTime(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Only these two features get the card-sectioned treatment (per the
// mobile-readability requirement for API Review / Coding Review) —
// every other feature keeps rendering exactly as before.
const SECTIONED_FEATURES = new Set(["apiReview", "codingReview"]);

export default function MessageBubble({ message, featureKey, conversationKey, onRetry, onRegenerate, isCode }) {
  const [copyState, setCopyState] = useState("idle"); // "idle" | "copied" | "error"
  const [shareState, setShareState] = useState("idle"); // "idle" | "shared" | "error"
  const { profile, profileImageSrc } = useAuth();
  const { updateMessage } = useConversations();
  const { push } = useToast();
  const isUser = message.role === "user";
  const useSections = SECTIONED_FEATURES.has(featureKey);
  const ResponseRenderer = useSections ? SectionedMarkdown : MarkdownMessage;
  const rendererProps = useSections ? { featureKey } : {};
  // Every assistant message renders through this same path — a live
  // finished response, a live in-progress preview, and a historical
  // message restored after refresh all look identical (requirement:
  // "the same professional renderer"). normalizeLegacyContent is a
  // no-op for ordinary prose; it only rewrites content in the rare case
  // a ChatMemory record still holds a pre-migration JSON DTO string, so
  // that never renders as raw JSON.
  const displayContent = isUser ? message.content : normalizeLegacyContent(message.content);

  const handleCopyText = async () => {
    // Always the plain rendered text — the backend never returns raw
    // JSON/DTO content for assistant messages, so there's nothing to
    // unwrap here; message.content is already the exact Markdown shown.

    const succeeded = await copyTextToClipboard(displayContent || "");
    setCopyState(succeeded ? "copied" : "error");
    setTimeout(() => setCopyState("idle"), 1500);
  };

  // Frontend-only: shares the response's own text, never a link to the
  // conversation (there's no backend share endpoint, and a conversation
  // is private) — native share sheet where supported, otherwise the same
  // clipboard fallback the Copy button uses, just with its own feedback.
  const handleShare = async () => {
    const text = displayContent || "";
    if (navigator.share) {
      try {
        await navigator.share({ title: "Nexora AI", text });
        setShareState("shared");
      } catch (err) {
        // The user closing the native share sheet also rejects the
        // promise as an AbortError — that's not a failure, say nothing.
        if (err?.name === "AbortError") return;
        setShareState("error");
        push("Couldn't open the share sheet. Try again.", "error");
      }
      setTimeout(() => setShareState("idle"), 1500);
      return;
    }

    const succeeded = await copyTextToClipboard(text);
    setShareState(succeeded ? "shared" : "error");
    push(
      succeeded ? "Copied — paste it anywhere to share." : "Couldn't copy. Try again.",
      succeeded ? "success" : "error",
    );
    setTimeout(() => setShareState("idle"), 1500);
  };

  return (
    <div className={`flex gap-3 animate-fade-in-up ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
      >
        {isUser ? (
          <Avatar username={profile?.username} email={profile?.email} imageSrc={profileImageSrc} size="sm" />
        ) : (
          <NexoraAvatar size="md" active={message.status === "loading"} />
        )}
      </div>

      <div className={`min-w-0 max-w-[85%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-1`}>
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-(--color-panel-raised) border border-(--color-border) text-(--color-text) w-fit min-w-[140px] sm:min-w-[220px] max-w-full"
              : "bg-transparent"
          }`}
        >
          {isUser ? (
            <p className={`break-anywhere text-sm whitespace-pre-wrap ${isCode ? "font-mono text-[13px]" : ""}`}>{message.content}</p>
          ) : message.status === "loading" ? (
            message.content ? (
              // Bytes have started arriving from the streamed response —
              // render them progressively as Markdown, exactly like the
              // finished response will look once the stream completes
              // (see runRequest in FeaturePage) — only the blinking
              // caret goes away at that point.
              <div className="space-y-2.5 animate-fade-in-up">
                <div className="flex items-center gap-2 text-xs font-medium text-(--color-text-faint)">
                  <NexoraAvatar size="xs" active />
                  Nexora AI is responding
                </div>
                <ResponseRenderer content={displayContent} isStreaming isCode={isCode} {...rendererProps} />
              </div>
            ) : (
              <ThinkingIndicator label="Nexora AI is working on your request" />
            )
          ) : message.status === "error" ? (
            <div className="space-y-2.5">
              {/* Whatever text had already streamed in before the failure —
                  a dropped connection must never erase content the user
                  already saw arriving; only the error banner below is new. */}
              {displayContent && <ResponseRenderer content={displayContent} isCode={isCode} {...rendererProps} />}
              <div
                className="flex items-start gap-2.5 rounded-lg border px-3.5 py-3"
                style={{ borderColor: "var(--tone-danger-border)", backgroundColor: "var(--tone-danger-bg)" }}
              >
                <AlertTriangle size={16} className="mt-0.5 shrink-0" style={{ color: "var(--tone-danger-text)" }} />
                <div className="flex-1 min-w-0">
                  <p className="break-anywhere text-sm text-(--color-text)">
                    {displayContent ? "The response was interrupted. " : ""}
                    {message.error}
                  </p>
                  {onRetry && (
                    <Button size="sm" variant="secondary" icon={RotateCcw} className="mt-2.5" onClick={onRetry}>
                      {displayContent ? "Reconnect" : "Retry"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <ResponseRenderer content={displayContent} isCode={isCode} {...rendererProps} />
          )}
        </div>

        {/*
          Action row: gap-4 (not the original gap-2) is deliberate, not
          decorative — each button below carries an invisible p-2 -m-2
          touch-target expansion (padding grows the tappable box, the
          matching negative margin pulls it right back so the visible
          icon spacing/row layout is otherwise unchanged). At the
          original gap-2 those expanded hit areas would overlap each
          other by a few px; gap-4 gives them just enough room to meet
          at a clean boundary instead, so a mistimed tap still resolves
          to one button, never its neighbor.
        */}
        <div className={`flex items-center gap-4 px-1 ${isUser ? "flex-row-reverse" : ""}`}>
          <span className="text-[11px] text-(--color-text-faint)">{formatTime(message.timestamp)}</span>
          {(isUser || (!isUser && message.status === "success" && displayContent)) && (
            <button
              onClick={handleCopyText}
              className={`-m-2 rounded-md p-2 text-(--color-text-faint) transition-colors hover:text-(--color-text-muted) ${
                copyState === "error" ? "text-(--color-danger)" : ""
              }`}
              aria-label={copyState === "error" ? "Copy failed, tap to retry" : "Copy message"}
              title={copyState === "error" ? "Couldn't copy — tap to retry" : "Copy message"}
            >
              {copyState === "copied" ? (
                <Check size={12} />
              ) : copyState === "error" ? (
                <AlertCircle size={12} />
              ) : (
                <Copy size={12} />
              )}
            </button>
          )}
          {!isUser && message.status === "success" && onRegenerate && (
            <button
              onClick={onRegenerate}
              className="-m-2 rounded-md p-2 text-(--color-text-faint) transition-colors hover:text-(--color-text-muted)"
              aria-label="Regenerate response"
              title="Regenerate response"
            >
              <RotateCcw size={12} />
            </button>
          )}
          {!isUser && message.status === "success" && displayContent && (
            <button
              onClick={handleShare}
              className={`-m-2 rounded-md p-2 text-(--color-text-faint) transition-colors hover:text-(--color-text-muted) ${
                shareState === "error" ? "text-(--color-danger)" : ""
              }`}
              aria-label={shareState === "error" ? "Share failed, tap to retry" : "Share message"}
              title={shareState === "error" ? "Couldn't share — tap to retry" : "Share"}
            >
              {shareState === "shared" ? (
                <Check size={12} />
              ) : shareState === "error" ? (
                <AlertCircle size={12} />
              ) : (
                <Share2 size={12} />
              )}
            </button>
          )}
          {!isUser && message.status === "success" && displayContent && (
            <LikeButton
              conversationMessageId={message.serverId}
              liked={!!message.liked}
              onChange={(nextLiked) =>
                updateMessage(featureKey, message.id, { liked: nextLiked }, conversationKey)
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
