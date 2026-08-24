import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import Button from "../ui/Button";

const CONSENT_STORAGE_KEY = "aica.cookieConsent";

/**
 * Purely a frontend concern — reads/writes one localStorage key and
 * nothing else, so no backend endpoint or configuration change is
 * needed for this. Shown once per browser until the person makes a
 * choice; never shown again afterwards (including "Decline", which is
 * itself a recorded decision, not a dismissal to ask again later).
 */
function readStoredConsent() {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null; // Storage unavailable (private browsing, etc.) — treat as undecided.
  }
}

export default function CookieConsent() {
  const [choice, setChoice] = useState(readStoredConsent);

  useEffect(() => {
    // Re-check on mount in case another tab already recorded a choice
    // (e.g. the person accepted in one tab; this one shouldn't still
    // show the banner once it renders).
    setChoice((current) => current ?? readStoredConsent());
  }, []);

  const record = (value) => {
    setChoice(value);
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, value);
    } catch {
      // Storage unavailable — the banner just won't stay dismissed across
      // reloads in this browser; not worth blocking the interaction over.
    }
  };

  if (choice) return null;

  return (
    // pointer-events-none on the full-width outer band, pointer-events-auto
    // only on the card itself — otherwise the transparent padding on either
    // side of the (max-w-2xl, centered) card would still capture clicks
    // across the entire viewport width and block whatever sits underneath it
    // (e.g. the prompt composer, which visually reaches the bottom edge too).
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="animate-fade-in-up pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4 sm:px-6 sm:pb-6"
    >
      <div className="pointer-events-auto flex w-full max-w-2xl flex-col items-start gap-3 rounded-2xl border border-(--color-border) bg-(--color-panel) p-4 shadow-token-lg backdrop-blur sm:flex-row sm:items-center sm:gap-4 sm:p-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--color-panel-raised) text-(--color-accent-1)">
          <Cookie size={18} aria-hidden="true" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-(--color-text)">Cookies &amp; Privacy</p>
          <p className="mt-1 text-sm leading-relaxed text-(--color-text-muted)">
            We use cookies and browser storage where necessary to provide authentication, preferences, and a
            reliable application experience. We don't use cookies for advertising.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" onClick={() => (window.location.href = "/privacy-policy")}>
            Privacy Policy
          </Button>
          <Button variant="ghost" size="sm" className="flex-1 sm:flex-none" onClick={() => record("declined")}>
            Decline
          </Button>
          <Button size="sm" className="flex-1 sm:flex-none" onClick={() => record("accepted")}>
            Accept All
          </Button>
        </div>
      </div>
    </div>
  );
}
