import { Sparkles, ShieldCheck, Zap, Compass } from "lucide-react";
import ThemeToggle from "../ui/ThemeToggle";

const HIGHLIGHTS = [
  { icon: Zap, text: "AI-powered roadmaps, interview prep, and resume review" },
  { icon: Compass, text: "One workspace for every step of your career journey" },
  { icon: ShieldCheck, text: "Your data stays private, always" },
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-dvh w-full bg-(--color-bg)">
      {/* Branding panel — hidden on small screens, reuses the exact brand
          mark and gradient treatment from the sidebar so the auth pages
          read as part of the same product. */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between overflow-hidden border-r border-(--color-border) bg-(--color-panel) p-10">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--color-accent-1), transparent 70%)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -right-16 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--color-accent-2), transparent 70%)" }}
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2) shadow-token-sm">
            <Sparkles size={18} className="text-white" />
          </div>
          <span className="brand-animate text-lg font-semibold tracking-tight">Nexora AI</span>
        </div>

        <div className="relative max-w-sm space-y-6 animate-fade-in-up">
          <h2 className="text-2xl font-semibold text-(--color-text) leading-snug">
            Your AI career assistant, in one place.
          </h2>
          <ul className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--color-panel-raised) border border-(--color-border)">
                  <Icon size={15} className="text-(--color-accent-1-strong)" />
                </div>
                <span className="text-sm text-(--color-text-muted) leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] text-(--color-text-faint)">Nexora AI · v1.0</p>
      </div>

      {/* Form panel */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center justify-between px-5 py-4 lg:justify-end lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2)">
              <Sparkles size={14} className="text-white" />
            </div>
            <span className="brand-animate text-sm font-semibold tracking-tight">Nexora AI</span>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-5 py-6 sm:px-8">
          <div className="w-full max-w-sm animate-fade-in-up">
            <div className="mb-7 space-y-1.5">
              <h1 className="text-2xl font-semibold text-(--color-text)">{title}</h1>
              {subtitle ? <p className="text-sm text-(--color-text-muted)">{subtitle}</p> : null}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
