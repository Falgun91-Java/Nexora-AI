import { Bot, User, Copy, Check, AlertCircle, RotateCcw, AlertTriangle } from "lucide-react";
import { useState } from "react";
import Button from "../ui/Button";
import ThinkingIndicator from "../ui/ThinkingIndicator";
import StructuredResult from "../features/StructuredResult";
import LinkedinPreview from "../features/LinkedinPreview";
import { copyTextToClipboard } from "../../utils/clipboard";

function formatTime(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageBubble({ message, featureKey, onRetry, onRegenerate, isCode }) {
  const [copyState, setCopyState] = useState("idle"); // "idle" | "copied" | "error"
  const isUser = message.role === "user";

  const handleCopyText = async () => {
    const succeeded = await copyTextToClipboard(message.content || "");
    setCopyState(succeeded ? "copied" : "error");
    setTimeout(() => setCopyState("idle"), 1500);
  };

  return (
    <div className={`flex gap-3 animate-fade-in-up ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser ? "bg-(--color-panel-raised) text-(--color-text-muted)" : "bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2) text-white"
        }`}
      >
        {isUser ? <User size={15} /> : <Bot size={15} />}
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
            <ThinkingIndicator label="Nexora AI is working on your request" />
          ) : message.status === "error" ? (
            <div
              className="flex items-start gap-2.5 rounded-lg border px-3.5 py-3"
              style={{ borderColor: "var(--tone-danger-border)", backgroundColor: "var(--tone-danger-bg)" }}
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0" style={{ color: "var(--tone-danger-text)" }} />
              <div className="flex-1 min-w-0">
                <p className="break-anywhere text-sm text-(--color-text)">{message.error}</p>
                {onRetry && (
                  <Button size="sm" variant="secondary" icon={RotateCcw} className="mt-2.5" onClick={onRetry}>
                    Retry
                  </Button>
                )}
              </div>
            </div>
          ) : message.data ? (
            featureKey === "linkedin" ? (
              <LinkedinPreview data={message.data} />
            ) : (
              <StructuredResult featureKey={featureKey} data={message.data} onRegenerate={onRegenerate} />
            )
          ) : (
            <p className="text-sm text-(--color-text-muted) whitespace-pre-wrap">{message.content}</p>
          )}
        </div>

        <div className={`flex items-center gap-2 px-1 ${isUser ? "flex-row-reverse" : ""}`}>
          <span className="text-[11px] text-(--color-text-faint)">{formatTime(message.timestamp)}</span>
          {isUser && (
            <button
              onClick={handleCopyText}
              className={`text-(--color-text-faint) hover:text-(--color-text-muted) ${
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
        </div>
      </div>
    </div>
  );
}
