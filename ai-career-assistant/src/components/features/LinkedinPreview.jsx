import { useState } from "react";
import { Copy, Check, AlertCircle, Link2 } from "lucide-react";
import Button from "../ui/Button";
import ResultSection from "./ResultSection";
import SmartValue from "./SmartValue";
import { TrendingUp } from "lucide-react";
import { copyTextToClipboard } from "../../utils/clipboard";
import { useToast } from "../ui/Toast";

export default function LinkedinPreview({ data }) {
  const [copyState, setCopyState] = useState("idle"); // "idle" | "copied" | "error"
  const { push } = useToast();

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(data?.profileSummary || "");
    setCopyState(succeeded ? "copied" : "error");
    if (!succeeded) push("Couldn't copy to clipboard. Try selecting and copying the text manually.", "error");
    setTimeout(() => setCopyState("idle"), 1500);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-(--color-border) bg-gradient-to-br from-sky-500/[0.06] to-transparent p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--tone-info-bg)", color: "var(--tone-info-text)" }}
            >
              <Link2 size={17} />
            </div>
            <div>
              <p className="text-sm font-semibold text-(--color-text)">LinkedIn Summary Preview</p>
              <p className="text-xs text-(--color-text-faint)">Ready to paste into your profile "About" section</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={copyState === "copied" ? Check : copyState === "error" ? AlertCircle : Copy}
            onClick={handleCopy}
            className={copyState === "error" ? "text-(--color-danger)" : ""}
          >
            {copyState === "copied" ? "Copied" : copyState === "error" ? "Couldn't copy" : "Copy"}
          </Button>
        </div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-(--color-text)">
          {data?.profileSummary}
        </p>
      </div>

      {data?.profileRecommendations !== undefined && (
        <ResultSection icon={TrendingUp} title="Recommendations">
          <SmartValue value={data.profileRecommendations} />
        </ResultSection>
      )}
    </div>
  );
}
