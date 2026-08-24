/**
 * The one consistent Nexora AI assistant identity, used everywhere an
 * assistant message/response appears (chat avatar, inline "responding"
 * badge, thinking indicator). Intentionally not a robot/mascot icon —
 * a compact spark/node mark in the app's own accent gradient, so it
 * reads as a brand mark rather than a generic chat-bot glyph.
 *
 * `active` drives the only "generation" animation in the app: a soft
 * pulsing glow ring, on for exactly as long as the real SSE stream is
 * open (callers pass `active={status === "loading"}") — never a fake
 * timer. Respects prefers-reduced-motion via the shared .nexora-pulse
 * CSS rule.
 */
const SIZES = {
  xs: "h-4 w-4",
  sm: "h-6 w-6",
  md: "h-8 w-8",
  lg: "h-9 w-9",
};

const ICON_SIZES = {
  xs: "62%",
  sm: "58%",
  md: "56%",
  lg: "56%",
};

export default function NexoraAvatar({ size = "md", active = false, className = "" }) {
  const dims = SIZES[size] || SIZES.md;
  const iconDim = ICON_SIZES[size] || ICON_SIZES.md;

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${dims} ${className}`} aria-hidden="true">
      {active && (
        <span
          className="nexora-pulse pointer-events-none absolute inset-0 rounded-full"
          style={{ background: "linear-gradient(135deg, var(--color-accent-1), var(--color-accent-2))" }}
        />
      )}
      <span
        className="relative flex h-full w-full items-center justify-center rounded-full"
        style={{
          background: "linear-gradient(135deg, var(--color-accent-1), var(--color-accent-2))",
          boxShadow: active ? "0 0 0 3px rgba(var(--color-accent-1-rgb), 0.16)" : "var(--shadow-sm)",
          transition: "box-shadow 0.3s ease",
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" style={{ width: iconDim, height: iconDim }}>
          <path
            d="M12.6 2.4 5.1 13.2h5.3L9 21.6l9.9-11.4h-5.7l4.2-7.8z"
            fill="white"
            fillOpacity="0.97"
          />
        </svg>
      </span>
    </span>
  );
}
