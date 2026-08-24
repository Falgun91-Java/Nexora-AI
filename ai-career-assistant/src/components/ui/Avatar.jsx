import { useEffect, useRef, useState } from "react";

/**
 * Derives up to 2 initials from a username, e.g. "falgun_kadiya" -> "FK",
 * "alex" -> "AL". Used as the fallback whenever no profile photo is
 * available (or fails to load) — the one consistent, non-fake
 * representation of the authenticated user used everywhere in the app.
 */
export function initialsFor(username, email) {
  const source = (username || email || "").trim();
  if (!source) return "?";

  const words = source.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-11 w-11 text-base",
  xl: "h-16 w-16 text-lg",
};

// A single dropped request (cold backend connection right after upload,
// a flaky mobile network, a cookie not yet attached to the very first
// request of the session) must not permanently condemn a real, existing
// photo to the initials fallback for the rest of the page's lifetime.
// Retry a couple of times with a fresh cache-busted URL before giving up.
const MAX_LOAD_RETRIES = 2;
const RETRY_DELAY_MS = 500;

/**
 * Renders the user's uploaded profile photo when `imageSrc` is given, with
 * a graceful loading state and an automatic fallback to the initials
 * avatar for a missing image, a photo whose retries are exhausted, or no
 * photo at all (imageSrc left unset). Never renders a broken-image icon.
 */
export default function Avatar({ username, email, imageSrc, size = "md", className = "" }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const retryTimerRef = useRef(null);

  // A fresh imageSrc (new upload, or a different user entirely) means any
  // previous load/failure/retry state no longer applies to what's about
  // to load.
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    setRetryCount(0);
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, [imageSrc]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const handleError = () => {
    if (retryCount < MAX_LOAD_RETRIES) {
      retryTimerRef.current = setTimeout(() => {
        // Bumping retryCount changes the `src` below (see resolvedSrc), so
        // the browser issues a genuinely new request instead of replaying
        // the same failed one from its cache.
        setRetryCount((count) => count + 1);
      }, RETRY_DELAY_MS * (retryCount + 1));
    } else {
      setFailed(true);
    }
  };

  const initials = initialsFor(username, email);
  const showImage = Boolean(imageSrc) && !failed;
  const resolvedSrc =
    showImage && retryCount > 0
      ? `${imageSrc}${imageSrc.includes("?") ? "&" : "?"}retry=${retryCount}`
      : imageSrc;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white shadow-token-sm ${
        showImage ? "bg-(--color-panel-raised)" : "bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2)"
      } ${SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      {showImage ? (
        <>
          <img
            src={resolvedSrc}
            alt=""
            onLoad={() => setLoaded(true)}
            onError={handleError}
            className={`h-full w-full object-cover transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
          />
          {!loaded && <div className="shimmer absolute inset-0 rounded-full" />}
        </>
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}
