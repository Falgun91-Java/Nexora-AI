import { useRef, useState } from "react";
import { ThumbsUp, Loader2 } from "lucide-react";
import { likeMessage } from "../../api/likeApi";
import { useToast } from "../ui/Toast";
import { ApiError } from "../../api/httpClient";

/**
 * Like/Unlike action for one persisted assistant ConversationMessage.
 * `conversationMessageId` must be the real backend id — see MessageBubble's
 * comment on `message.serverId` for why this can currently be null (the
 * backend doesn't expose a per-message id on the SSE stream or on
 * GET /conversations/{id}/messages yet). Per the integration spec: while
 * unavailable, the button stays visible but disabled rather than sending a
 * request against a made-up id.
 */
export default function LikeButton({ conversationMessageId, liked, onChange }) {
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const { push } = useToast();

  const handleClick = async () => {
    if (inFlight.current || !conversationMessageId) return;
    inFlight.current = true;
    setPending(true);
    // Same endpoint toggles both directions — liking an already-liked
    // message sends liked:false and removes it.
    const nextLiked = !liked;
    try {
      const body = await likeMessage(conversationMessageId, nextLiked, null);
      onChange?.(nextLiked);
      // Use the backend's own confirmation text, never a hardcoded string.
      if (body?.message) push(body.message, "success");
    } catch (err) {
      const text = err instanceof ApiError ? err.message : "Couldn't update your like. Try again.";
      push(text, "error");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  const disabled = !conversationMessageId || pending;

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`-m-2 rounded-md p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        liked
          ? "text-(--color-accent-1) hover:text-(--color-accent-1)"
          : "text-(--color-text-faint) hover:text-(--color-text-muted)"
      }`}
      aria-label={liked ? "Unlike this response" : "Like this response"}
      aria-pressed={liked}
      title={
        !conversationMessageId
          ? "Preparing this message for likes..."
          : liked
            ? "Unlike"
            : "Like this response"
      }
    >
      {pending ? (
        <Loader2 size={12} className="animate-spin" />
      ) : (
        <ThumbsUp size={12} className={`transition-transform ${liked ? "scale-110 fill-current" : "scale-100"}`} />
      )}
    </button>
  );
}
