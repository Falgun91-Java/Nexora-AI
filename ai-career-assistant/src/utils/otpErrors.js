// The backend is the source of truth for every OTP / password-recovery
// message. This file only does two things:
//   1. Pulls the backend's actual message out of an ApiError as-is
//      (never rephrases, never truncates, never adds prefixes).
//   2. Provides a professional, generic fallback for the rare case where
//      the backend genuinely didn't send a usable message (e.g. a raw
//      network failure, or a 500 with no body) — per the requirement to
//      never leak stack traces / Redis / DB internals to the user.

function bodyMessage(raw) {
  if (raw && typeof raw === "object") return raw.message || raw.error || "";
  if (typeof raw === "string") return raw.trim();
  return "";
}

// httpClient's ApiError.message is prefixed with "HTTP <status>: " for
// internal debugging/logging purposes. The OTP flow needs the *exact*
// backend response text, with no HTTP-status framing in front of it, so
// this reads straight from err.raw (the parsed response body) instead.
export function extractOtpMessage(err) {
  return bodyMessage(err?.raw);
}

const FALLBACK_BY_STATUS = {
  400: "That request wasn't valid. Please check the details and try again.",
  401: "You're not authorized to do that. Please restart the process.",
  404: "We couldn't reach that service. Please try again in a moment.",
  429: "Too many requests. Please wait a moment before trying again.",
  500: "Something went wrong on our end. Please try again.",
  503: "This service is temporarily unavailable. Please try again shortly.",
};

/**
 * Resolves the message to show the user for any OTP/password-recovery API
 * failure: the backend's own message when it provided one, otherwise a
 * professional fallback keyed off the HTTP status — never an internal
 * error string.
 */
export function describeOtpError(err) {
  const backendMessage = extractOtpMessage(err);
  if (backendMessage) return backendMessage;

  if (!err || err.status === 0 || err.status === undefined) {
    return "Could not reach the server. Please check your connection and try again.";
  }
  return FALLBACK_BY_STATUS[err.status] || "Something went wrong. Please try again.";
}
