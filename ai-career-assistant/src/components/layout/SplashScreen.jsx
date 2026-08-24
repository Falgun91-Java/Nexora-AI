import { useEffect, useState } from "react";

// Full timeline, in ms from mount (see the matching keyframes/delays in
// index.css's "Premium initial-load splash screen" block):
//   0    → ambient background begins fading in
//   50   → soft glow orb behind the logo begins fading/scaling in
//   150  → logo fades in + scales to its final size (slight settle, no bounce)
//   500  → a single soft light sweep passes across the logo once
//   680  → "Nexora AI" wordmark reveals
//   ~300 → 3 minimal ambient particles begin a slow, subtle float (looping,
//          but irrelevant past unmount)
// HOLD_MS is when the exit cross-fade begins — chosen so it starts only
// once the wordmark reveal (680 + 320 = 1000ms) has had a moment to settle,
// not before. EXIT_MS is the exit itself. Total ≈ 1.85s, comfortably
// inside the 1.5–3s target and never blocking entry into the app.
const HOLD_MS = 1450;
const EXIT_MS = 400;

/**
 * Premium initial-load entrance animation. Mounts once at the top of the
 * app (see App.jsx) and unmounts itself for good — it never reappears on
 * client-side route changes, matching the existing app lifecycle rather
 * than adding an arbitrary extra delay.
 *
 * Built entirely from `transform`/`opacity` animations (GPU-friendly, no
 * layout thrash) plus a single blurred glow element — no particle
 * system, no JS-driven animation loop. Reads the same theme CSS
 * variables as the rest of the app, so it automatically matches
 * whichever of light/dark was already applied to <html> before React
 * mounted (see the inline theme script in index.html) — no separate
 * light/dark branching needed here.
 *
 * The exit is a single opacity+scale cross-dissolve of this whole layer,
 * so the app underneath is revealed continuously rather than the splash
 * vanishing to a blank frame first.
 */
export default function SplashScreen() {
  const [phase, setPhase] = useState("visible"); // "visible" | "leaving" | "gone"

  useEffect(() => {
    const holdTimer = setTimeout(() => setPhase("leaving"), HOLD_MS);
    return () => clearTimeout(holdTimer);
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return undefined;
    const exitTimer = setTimeout(() => setPhase("gone"), EXIT_MS);
    return () => clearTimeout(exitTimer);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      role="presentation"
      aria-hidden="true"
      className={`splash-root fixed inset-0 z-[999] flex items-center justify-center overflow-hidden bg-(--color-bg) ${
        phase === "leaving" ? "splash-root-leaving pointer-events-none" : ""
      }`}
      style={{ transitionDuration: `${EXIT_MS}ms` }}
    >
      {/* Ambient background wash — a soft, off-center radial tint using the
          app's own accent colors, not a separate art-directed background. */}
      <div className="splash-ambient absolute inset-0" />

      <div className="relative flex flex-col items-center gap-5">
        {/* Minimal ambient particles — three, not a system. Purely
            decorative, positioned around the logo. */}
        <span className="splash-particle splash-particle-1" />
        <span className="splash-particle splash-particle-2" />
        <span className="splash-particle splash-particle-3" />

        {/* Soft glow orb sitting behind the logo. */}
        <div className="splash-glow absolute" />

        <div className="splash-mark relative flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
          <img
            src="/favicon.svg"
            alt="Nexora AI"
            width={48}
            height={46}
            className="h-full w-full"
            draggable={false}
          />
          {/* Light sweep — a single soft diagonal band that passes across
              the logo once, masked to the logo's own bounds. */}
          <span className="splash-sweep" />
        </div>

        <p className="splash-word text-xs font-semibold uppercase tracking-[0.28em] text-(--color-text-muted) sm:text-sm">
          Nexora AI
        </p>
      </div>
    </div>
  );
}
