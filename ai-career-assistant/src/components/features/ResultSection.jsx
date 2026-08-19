import { useState } from "react";
import { ChevronDown } from "lucide-react";

const TONE_STYLES = {
  danger: { bg: "var(--tone-danger-bg)", text: "var(--tone-danger-text)" },
  warning: { bg: "var(--tone-warning-bg)", text: "var(--tone-warning-text)" },
  success: { bg: "var(--tone-success-bg)", text: "var(--tone-success-text)" },
  default: { bg: "var(--tone-accent-bg)", text: "var(--tone-accent-text)" },
};

export default function ResultSection({ icon: Icon, title, children, defaultOpen = true, tone = "default" }) {
  const [open, setOpen] = useState(defaultOpen);
  const toneStyle = TONE_STYLES[tone] || TONE_STYLES.default;

  return (
    <div className="elevate rounded-xl border border-(--color-border) bg-(--color-panel) overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-(--color-panel-raised)/50"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2.5">
          {Icon && (
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
              style={{ backgroundColor: toneStyle.bg, color: toneStyle.text }}
            >
              <Icon size={15} />
            </span>
          )}
          <span className="text-sm font-semibold text-(--color-text)">{title}</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-(--color-text-faint) transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-(--color-border) px-4 py-4 animate-fade-in-up">{children}</div>
      )}
    </div>
  );
}
