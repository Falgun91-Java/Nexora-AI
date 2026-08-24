import { SkeletonBlock } from "./Skeleton";
import NexoraAvatar from "../chat/NexoraAvatar";

export default function ThinkingIndicator({ label = "Nexora AI is working on your request" }) {
  return (
    <div className="w-full max-w-md space-y-4 py-1">
      <div className="flex items-center gap-2.5">
        <NexoraAvatar size="sm" active />
        <span className="text-xs font-medium text-(--color-text-muted)">{label}…</span>
      </div>
      <div className="thinking-bar h-[3px] w-full rounded-full" />
      <SkeletonBlock />
    </div>
  );
}
