import { Sparkles } from "lucide-react";
import { SkeletonBlock } from "./Skeleton";

export default function ThinkingIndicator({ label = "Nexora AI is working on your request" }) {
  return (
    <div className="w-full max-w-md space-y-4 py-1">
      <div className="flex items-center gap-2.5">
        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2)">
          <Sparkles size={14} className="text-white animate-pulse-soft" />
        </div>
        <span className="text-xs font-medium text-(--color-text-muted)">{label}…</span>
      </div>
      <div className="thinking-bar h-[3px] w-full rounded-full" />
      <SkeletonBlock />
    </div>
  );
}
