import { Loader2 } from "lucide-react";

// The standard 4-color "G" glyph used on official "Sign in with Google"
// buttons — a fixed brand mark, not a themeable icon, so its colors are
// hardcoded per Google's own button guidelines rather than pulled from
// our theme tokens (same treatment real Google sign-in buttons use in
// both light and dark UIs).
export function GoogleGlyph() {
  return (
    <svg width="19" height="19" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.71v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.61z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.81.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.94v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.16.28-1.7V4.96H.94A9 9 0 0 0 0 9c0 1.45.35 2.83.94 4.04l3.01-2.34z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .94 4.96l3.01 2.34C4.66 5.17 6.65 3.58 9 3.58z"
      />
    </svg>
  );
}

// The full OAuth2 handshake is 100% owned by the backend (Spring Security
// + the existing OAuth2SuccessHandler) — this key only remembers, on the
// frontend side, that a Google sign-in redirect is in flight, so that
// whichever page the browser lands back on (this one, on a same-page
// failure redirect, or /oauth2/redirect) can render a professional
// message instead of a raw/blank state.
export const OAUTH_PROVIDER_STORAGE_KEY = "aica.oauth.pendingProvider";

export default function SocialAuthButton({ loading, disabled, onClick }) {
  const label = "Continue with Google";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={label}
      aria-busy={loading}
      // google-shimmer-btn: a single soft light streak in Google's brand
      // colors glides once across the button, left to right, then pauses
      // for a few seconds before repeating — never a continuously
      // spinning/rotating effect. See index.css for the keyframes.
      className="google-shimmer-btn relative inline-flex h-12 w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl border border-(--color-border) bg-(--color-panel-raised) text-sm font-semibold text-(--color-text) shadow-token-sm transition-all duration-150 hover:border-(--color-accent-1)/35 hover:bg-(--color-panel-overlay) hover:shadow-token-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-1)/40"
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : <GoogleGlyph />}
      <span>{loading ? "Redirecting…" : label}</span>
    </button>
  );
}
