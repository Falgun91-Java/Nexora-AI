const DEV = import.meta.env.DEV;

const STYLE_REQ = "color:#8b5cf6;font-weight:600";
const STYLE_OK = "color:#10b981;font-weight:600";
const STYLE_ERR = "color:#ef4444;font-weight:600";

const SENSITIVE_KEYS = /^(password|newPassword|confirmPassword|currentPassword)$/i;

function safePreview(body) {
  if (body instanceof FormData) {
    const entries = {};
    for (const [key, value] of body.entries()) {
      entries[key] = SENSITIVE_KEYS.test(key)
        ? "***REDACTED***"
        : value instanceof File
          ? `File(${value.name}, ${value.size} bytes, ${value.type || "unknown type"})`
          : value;
    }
    return entries;
  }
  if (body && typeof body === "object") {
    const redacted = {};
    for (const [key, value] of Object.entries(body)) {
      redacted[key] = SENSITIVE_KEYS.test(key) ? "***REDACTED***" : value;
    }
    return redacted;
  }
  return body;
}

/** Logs an outgoing request. Only active in dev builds (import.meta.env.DEV). */
export function logRequest(method, url, payload) {
  if (!DEV) return;
  // eslint-disable-next-line no-console
  console.groupCollapsed(`%c→ API ${method} ${url}`, STYLE_REQ);
  // eslint-disable-next-line no-console
  console.log("URL:", url);
  // eslint-disable-next-line no-console
  console.log("Method:", method);
  if (payload !== undefined) {
    // eslint-disable-next-line no-console
    console.log("Payload:", safePreview(payload));
  }
  // eslint-disable-next-line no-console
  console.groupEnd();
}

/** Logs a completed response (success or failure). Only active in dev builds. */
export function logResponse(method, url, status, body, durationMs) {
  if (!DEV) return;
  const ok = status >= 200 && status < 300;
  // eslint-disable-next-line no-console
  console.groupCollapsed(`%c← API ${method} ${url} — ${status} (${durationMs}ms)`, ok ? STYLE_OK : STYLE_ERR);
  // eslint-disable-next-line no-console
  console.log("Status:", status);
  // eslint-disable-next-line no-console
  console.log("Body:", body);
  // eslint-disable-next-line no-console
  console.groupEnd();
}

/** Logs a request that never got a response at all (network failure / CORS block). */
export function logNetworkFailure(method, url, error) {
  if (!DEV) return;
  // eslint-disable-next-line no-console
  console.groupCollapsed(`%c✕ API ${method} ${url} — NETWORK FAILURE`, STYLE_ERR);
  // eslint-disable-next-line no-console
  console.log(
    "No response was received. This usually means the backend at",
    url,
    "is not running, unreachable, or blocked by CORS."
  );
  // eslint-disable-next-line no-console
  console.error(error);
  // eslint-disable-next-line no-console
  console.groupEnd();
}
