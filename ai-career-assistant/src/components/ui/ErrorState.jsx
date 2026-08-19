import { AlertTriangle, RotateCcw } from "lucide-react";
import Button from "./Button";

export default function ErrorState({ message, onRetry }) {
  return (
    <div
      className="flex flex-col items-center text-center gap-3 rounded-xl border px-6 py-8"
      style={{ borderColor: "var(--tone-danger-border)", backgroundColor: "var(--tone-danger-bg)" }}
    >
      <AlertTriangle size={22} style={{ color: "var(--tone-danger-text)" }} />
      <p className="break-anywhere text-sm text-(--color-text)">{message || "Something went wrong. Please try again."}</p>
      {onRetry && (
        <Button size="sm" variant="secondary" icon={RotateCcw} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
