import { useState } from "react";
import { Copy, Check, AlertCircle, RotateCcw } from "lucide-react";
import ResultSection from "./ResultSection";
import SmartValue from "./SmartValue";
import Button from "../ui/Button";
import { RESULT_CONFIGS } from "./resultConfigs";
import { resultToPlainText, humanizeKey } from "../../utils/formatResult";
import { copyTextToClipboard } from "../../utils/clipboard";
import { useToast } from "../ui/Toast";

/**
 * Renders any feature's AI response as scannable sections instead of
 * raw JSON, driven by RESULT_CONFIGS. Falls back gracefully for any
 * field present in the response but not in the config.
 */
export default function StructuredResult({ featureKey, data, onRegenerate }) {
  const [copyState, setCopyState] = useState("idle"); // "idle" | "copied" | "error"
  const { push } = useToast();
  const config = RESULT_CONFIGS[featureKey] || [];
  const configuredKeys = new Set(config.map((c) => c.key));
  // `id`/`conversationId` are excluded defensively in case a feature's
  // DTO ever includes one — the real conversation id is transport
  // metadata read off the SSE stream itself (see api/httpClient's
  // apiPostJsonStream and ConversationContext's reconcileConversationId),
  // never part of the AI result content, so it must never be shown as a
  // fallback section even if it happens to appear on `data`.
  const NON_DISPLAY_KEYS = new Set(["id", "conversationId"]);
  const extraKeys = Object.keys(data || {}).filter((k) => !configuredKeys.has(k) && !NON_DISPLAY_KEYS.has(k));

  const handleCopy = async () => {
    // Human-readable text only — never the underlying JSON DTO.
    const succeeded = await copyTextToClipboard(resultToPlainText(config, data));
    setCopyState(succeeded ? "copied" : "error");
    if (!succeeded) push("Couldn't copy to clipboard. Try selecting and copying the text manually.", "error");
    setTimeout(() => setCopyState("idle"), 1500);
  };

  let sectionIndex = 0;
  const scoreField = config.find((c) => c.hint === "score" && data?.[c.key] !== undefined);
  const score = scoreField ? Number(data[scoreField.key]) : null;
  const scoreTone = score === null ? "default" : score >= 75 ? "success" : score >= 50 ? "warning" : "danger";
  const SCORE_TONE_STYLES = {
    danger: { bg: "var(--tone-danger-bg)", text: "var(--tone-danger-text)" },
    warning: { bg: "var(--tone-warning-bg)", text: "var(--tone-warning-text)" },
    success: { bg: "var(--tone-success-bg)", text: "var(--tone-success-text)" },
    default: { bg: "var(--tone-accent-bg)", text: "var(--tone-accent-text)" },
  };

  return (
    <div className="space-y-3">
      {score !== null && !Number.isNaN(score) && (
        <div className="elevate flex items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-panel) p-4 animate-fade-in-up">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold"
            style={{ backgroundColor: SCORE_TONE_STYLES[scoreTone].bg, color: SCORE_TONE_STYLES[scoreTone].text }}
          >
            {score}
          </div>
          <div>
            <p className="text-sm font-semibold text-(--color-text)">{scoreField.label}</p>
            <p className="text-xs text-(--color-text-faint)">Out of 100, based on the AI's analysis</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button
          size="sm"
          variant="ghost"
          icon={copyState === "copied" ? Check : copyState === "error" ? AlertCircle : Copy}
          onClick={handleCopy}
          className={copyState === "error" ? "text-(--color-danger)" : ""}
        >
          <span className={copyState !== "idle" ? "animate-pop inline-block" : "inline-block"}>
            {copyState === "copied" ? "Copied" : copyState === "error" ? "Couldn't copy" : "Copy response"}
          </span>
        </Button>
        {onRegenerate && (
          <Button size="sm" variant="ghost" icon={RotateCcw} onClick={onRegenerate}>
            Regenerate
          </Button>
        )}
      </div>

      {config.map(({ key, label, icon, tone, hint }) => {
        if (hint === "score") return null;
        if (data?.[key] === undefined) return null;
        const delay = sectionIndex++ * 60;
        return (
          <div key={key} className="animate-fade-in-up" style={{ animationDelay: `${delay}ms` }}>
            <ResultSection icon={icon} title={label} tone={tone}>
              <SmartValue value={data[key]} tone={hint} />
            </ResultSection>
          </div>
        );
      })}

      {extraKeys.map((key) => {
        const delay = sectionIndex++ * 60;
        return (
          <div key={key} className="animate-fade-in-up" style={{ animationDelay: `${delay}ms` }}>
            <ResultSection title={humanizeKey(key)} defaultOpen={false}>
              <SmartValue value={data[key]} />
            </ResultSection>
          </div>
        );
      })}
    </div>
  );
}
