import { useEffect, useRef, useState } from "react";
import { Pencil, Sparkles } from "lucide-react";

/**
 * Renders the conversation title in the chat header.
 *
 * Three states, driven entirely by ConversationContext's real fields —
 * never a fake timer:
 *
 *   - titleStatus === "generating": the actual POST /written-conversation-name
 *     request is in flight. Shows a shimmering "AI is creating a title…"
 *     placeholder.
 *   - a genuine "generating" -> "done" transition just happened (i.e. the
 *     backend response for THIS conversation's title just landed): the new
 *     title is revealed with a character-by-character typing animation and
 *     a soft caret, then settles with a gentle fade.
 *   - anything else (a title restored after refresh, derived from the first
 *     message, restored via cross-device sync, manually renamed, or simply
 *     re-rendered because the user switched back to this conversation):
 *     the title is shown immediately, with no animation. Restoring a value
 *     that already exists is not "AI writing" and must never replay the
 *     typing effect.
 *
 * Switching conversations (a different `conversation.key`) always resets to
 * the "show immediately" path — the animation is scoped to the exact
 * conversation that just finished generating, never carried over to
 * whichever conversation happens to be active when the response arrives
 * (callers already guard that at the data layer; this just avoids
 * re-animating on unrelated re-renders).
 */
function prefersReducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export default function ConversationTitle({ conversation, onStartEdit }) {
  const title = conversation?.title || "";
  const titleStatus = conversation?.titleStatus;
  const key = conversation?.key;

  const [displayText, setDisplayText] = useState(title);
  const [isTyping, setIsTyping] = useState(false);
  const [justSettled, setJustSettled] = useState(false);
  const prevStatusRef = useRef(titleStatus);
  const prevKeyRef = useRef(key);

  useEffect(() => {
    const switchedConversation = prevKeyRef.current !== key;
    const prevStatus = prevStatusRef.current;
    prevKeyRef.current = key;
    prevStatusRef.current = titleStatus;

    const isFreshGeneration = !switchedConversation && prevStatus === "generating" && titleStatus === "done" && title;

    if (!isFreshGeneration || prefersReducedMotion()) {
      setIsTyping(false);
      setDisplayText(title);
      return undefined;
    }

    // Real typewriter reveal of the title the backend just returned — pace
    // scales with length so a long title doesn't drag and a short one
    // doesn't flash by instantly.
    setIsTyping(true);
    setJustSettled(false);
    setDisplayText("");
    let i = 0;
    const charDelay = Math.max(14, Math.min(38, Math.round(480 / title.length)));
    const interval = setInterval(() => {
      i += 1;
      setDisplayText(title.slice(0, i));
      if (i >= title.length) {
        clearInterval(interval);
        setIsTyping(false);
        setJustSettled(true);
      }
    }, charDelay);
    return () => clearInterval(interval);
  }, [title, titleStatus, key]);

  useEffect(() => {
    if (!justSettled) return undefined;
    const t = setTimeout(() => setJustSettled(false), 350);
    return () => clearTimeout(t);
  }, [justSettled]);

  if (titleStatus === "generating") {
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium">
        <Sparkles size={13} className="shrink-0 text-(--color-accent-1) animate-pulse-soft" />
        <span className="title-generating-text">AI is creating a title…</span>
      </p>
    );
  }

  return (
    <>
      <p className={`truncate text-sm font-medium text-(--color-text) ${justSettled ? "animate-fade-in-up" : ""}`}>
        {displayText}
        {isTyping && <span className="title-caret" aria-hidden="true" />}
      </p>
      {!isTyping && (
        <button
          onClick={onStartEdit}
          aria-label="Rename conversation"
          className="shrink-0 text-(--color-text-faint) opacity-0 transition-opacity hover:text-(--color-text) group-hover:opacity-100 focus:opacity-100"
          style={{ opacity: 1 }}
        >
          <Pencil size={13} />
        </button>
      )}
    </>
  );
}
