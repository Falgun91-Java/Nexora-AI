import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";

const TONE = {
  success: {
    Icon: CheckCircle2,
    text: "var(--tone-success-text)",
    border: "var(--tone-success-border)",
    glow: "rgba(16, 185, 129, 0.22)",
  },
  error: {
    Icon: XCircle,
    text: "var(--tone-danger-text)",
    border: "var(--tone-danger-border)",
    glow: "rgba(239, 68, 68, 0.22)",
  },
  warning: {
    Icon: AlertTriangle,
    text: "var(--tone-warning-text)",
    border: "var(--tone-warning-border)",
    glow: "rgba(245, 158, 11, 0.22)",
  },
  info: {
    Icon: Info,
    text: "var(--tone-info-text)",
    border: "var(--tone-info-border)",
    glow: "rgba(56, 189, 248, 0.22)",
  },
};

// Single notification card — the reusable unit the OTP/password-recovery
// flow (and anything else) triggers through NotificationProvider. Visuals
// reuse the app's own glass/tone/shadow tokens so it reads as a native
// part of Nexora AI rather than a bolted-on widget.
export default function AppNotification({ type = "info", title, message, leaving = false, onDismiss }) {
  const tone = TONE[type] || TONE.info;
  const { Icon } = tone;

  return (
    <div
      role={type === "error" || type === "warning" ? "alert" : "status"}
      className={`glass shadow-token-lg pointer-events-auto flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 ${
        leaving ? "app-notification-out" : "app-notification-in"
      }`}
      style={{
        borderColor: tone.border,
        boxShadow: `0 0 0 1px ${tone.border}, 0 0 20px 1px ${tone.glow}`,
      }}
    >
      <Icon size={19} className="mt-0.5 shrink-0" style={{ color: tone.text }} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="break-anywhere text-sm font-semibold text-(--color-text)">{title}</p> : null}
        {message ? (
          <p className={`break-anywhere text-sm text-(--color-text-muted) ${title ? "mt-0.5" : ""}`}>{message}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="shrink-0 text-(--color-text-faint) transition-colors duration-150 hover:text-(--color-text)"
      >
        <X size={16} />
      </button>
    </div>
  );
}
