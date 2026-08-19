const TONE_VARS = {
  neutral: { bg: "var(--color-panel-raised)", text: "var(--color-text-muted)", border: "var(--color-border)" },
  success: { bg: "var(--tone-success-bg)", text: "var(--tone-success-text)", border: "var(--tone-success-border)" },
  warning: { bg: "var(--tone-warning-bg)", text: "var(--tone-warning-text)", border: "var(--tone-warning-border)" },
  danger: { bg: "var(--tone-danger-bg)", text: "var(--tone-danger-text)", border: "var(--tone-danger-border)" },
  info: { bg: "var(--tone-info-bg)", text: "var(--tone-info-text)", border: "var(--tone-info-border)" },
  accent: { bg: "var(--tone-accent-bg)", text: "var(--tone-accent-text)", border: "var(--tone-accent-border)" },
};

export default function Badge({ tone = "neutral", children, className = "" }) {
  const v = TONE_VARS[tone] || TONE_VARS.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${className}`}
      style={{ backgroundColor: v.bg, color: v.text, borderColor: v.border }}
    >
      {children}
    </span>
  );
}
