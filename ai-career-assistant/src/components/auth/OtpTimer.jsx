import { useEffect, useState } from "react";

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Purely informational countdown — shows how long the backend's OTP stays
 * valid for. It never blocks submission and never invents its own
 * rate-limit rule: if the person submits after this hits zero (or their
 * clock is skewed relative to the server), the backend's own "OTP has
 * expired" response is still what's shown, via the normal error path.
 *
 * `expiresAt` is a timestamp (ms) recomputed from Date.now() each tick, so
 * a backgrounded/throttled tab can't drift the countdown — it just jumps
 * to the correct remaining time as soon as it's active again.
 */
export default function OtpTimer({ expiresAt, totalSeconds = 300 }) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.round((expiresAt - Date.now()) / 1000))
  );

  useEffect(() => {
    const tick = () => setSecondsLeft(Math.max(0, Math.round((expiresAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const fraction = Math.min(1, Math.max(0, secondsLeft / totalSeconds));
  const offset = CIRCUMFERENCE * (1 - fraction);
  const expired = secondsLeft <= 0;
  const critical = !expired && secondsLeft <= 20;
  const warn = !expired && secondsLeft <= 60;

  const ringColor = expired
    ? "var(--tone-danger-text)"
    : critical
      ? "var(--tone-danger-text)"
      : warn
        ? "var(--tone-warning-text)"
        : "var(--color-accent-1)";

  return (
    <div
      className={`flex items-center justify-center gap-2.5 animate-fade-in-up ${critical ? "otp-timer-urgent" : ""}`}
      role="timer"
      aria-live="off"
    >
      <span className="relative inline-flex h-12 w-12 shrink-0 items-center justify-center">
        <svg width="48" height="48" viewBox="0 0 48 48" className="-rotate-90">
          <circle cx="24" cy="24" r={RADIUS} fill="none" strokeWidth="3" stroke="var(--color-border)" />
          <circle
            cx="24"
            cy="24"
            r={RADIUS}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            stroke={ringColor}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1s linear, stroke 0.4s ease" }}
          />
        </svg>
        <span
          className="absolute text-[10px] font-mono font-semibold tabular-nums"
          style={{ color: ringColor }}
        >
          {formatClock(Math.max(0, secondsLeft))}
        </span>
      </span>
      <span className="text-xs text-(--color-text-muted)">
        {expired ? (
          <span className="font-medium" style={{ color: "var(--tone-danger-text)" }}>
            Code expired — request a new one.
          </span>
        ) : (
          <>
            Code expires in <span className="font-medium text-(--color-text)">{formatClock(secondsLeft)}</span>
          </>
        )}
      </span>
    </div>
  );
}
