import { logRequest, logResponse, logNetworkFailure } from "./apiLogger";

// In dev, leave VITE_API_BASE_URL blank so requests hit the same origin and
// get forwarded to the backend by the Vite proxy (see vite.config.js) —
// this sidesteps CORS entirely during development. In a production build
// (no dev proxy available), fall back to the real backend origin.
const CONFIGURED_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
const BASE_URL = CONFIGURED_BASE || (import.meta.env.DEV ? "" : "http://localhost:8080");
const API_PREFIX = "/api/v1";

export class ApiError extends Error {
  constructor(status, message, raw) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.raw = raw;
  }
}

const STATUS_MESSAGES = {
  400: "That request wasn't valid. Check the details and try again.",
  401: "You need to sign in again to continue.",
  403: "You don't have access to do that.",
  404: "We couldn't find that backend endpoint. Check the API route.",
  429: "AI request limit reached. Please wait a moment and try again.",
  500: "Something went wrong on the backend. Please try again.",
  503: "The AI service is temporarily unavailable. Please try again shortly.",
};

function friendlyMessage(status, backendMessage) {
  const base = (backendMessage && typeof backendMessage === "string" && backendMessage) || STATUS_MESSAGES[status] || `Request failed (${status}).`;
  // Always surface the real HTTP status alongside the message, per debugging requirements —
  // errors are never hidden behind a generic "Generating..." state.
  return `HTTP ${status}: ${base}`;
}

async function parseBody(response) {
  // Read as text first, always. Some backends (this one included, for the
  // OTP verification endpoint) return a raw String body but still set
  // Content-Type: application/json because of the request's Accept header.
  // That body is NOT valid JSON (no surrounding quotes), so calling
  // response.json() directly throws and — critically — the exact backend
  // message ("OTP has been verified" / "Invalid OTP" / "OTP has expired")
  // would be lost, even though the request succeeded. Reading text first
  // and only attempting to parse it as JSON afterwards means we always
  // recover the real backend message either way.
  let text;
  try {
    text = await response.text();
  } catch {
    return null;
  }

  if (!text) return null;

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch {
      // Content-Type said JSON but the body was plain text — fall back to
      // the raw text itself rather than discarding the backend's message.
      return text;
    }
  }

  return text;
}

/** Builds a full URL for an /api/v1 conversation-scoped endpoint. */
export function buildUrl(path, params = {}) {
  const url = new URL(`${BASE_URL}${API_PREFIX}${path}`, window.location.origin);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  });
  return BASE_URL ? url.toString() : `${url.pathname}${url.search}`;
}

async function execute(method, url, { payload, fetchOptions = {}, signal } = {}) {
  logRequest(method, url, payload);
  const startedAt = performance.now();

  let response;
  try {
    response = await fetch(url, { ...fetchOptions, signal });
  } catch (err) {
    logNetworkFailure(method, url, err);
    if (err?.name === "AbortError") throw err;
    throw new ApiError(
      0,
      `Could not reach the backend at ${url}. Is it running, and does it allow CORS from this origin?`,
      err?.message
    );
  }

  const body = await parseBody(response);
  const durationMs = Math.round(performance.now() - startedAt);
  logResponse(method, url, response.status, body, durationMs);

  if (!response.ok) {
    const backendMessage = body && typeof body === "object" ? body.message || body.error : body;
    throw new ApiError(response.status, friendlyMessage(response.status, backendMessage), body);
  }

  return body;
}

export async function apiPostJson(path, body, options = {}) {
  const url = buildUrl(path);
  return execute("POST", url, {
    payload: body,
    fetchOptions: {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    },
    signal: options.signal,
  });
}

export async function apiPutJson(path, body, options = {}) {
  const url = buildUrl(path);
  return execute("PUT", url, {
    payload: body,
    fetchOptions: {
      method: "PUT",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body ?? {}),
    },
    signal: options.signal,
  });
}

// GET helper, mirrors apiPostJson's error/logging behavior. Uses the same
// credentials mode as every other request in this file (fetch's own
// "same-origin" default) so this doesn't change how auth is carried —
// that's already handled for POST calls today via the dev proxy /
// VITE_API_BASE_URL, and this endpoint rides the same path.
export async function apiGetJson(path, options = {}) {
  const url = buildUrl(path, options.params);
  return execute("GET", url, {
    fetchOptions: {
      method: "GET",
      headers: { Accept: "application/json" },
    },
    signal: options.signal,
  });
}

/**
 * XHR-based multipart upload with progress reporting (fetch has no native
 * upload-progress event), used by the resume analyzer.
 */
export function apiPostMultipartWithProgress(path, formData, { onProgress, signal } = {}) {
  const url = buildUrl(path);
  const method = "POST";
  logRequest(method, url, formData);
  const startedAt = performance.now();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      const durationMs = Math.round(performance.now() - startedAt);
      let body = xhr.response;
      if (body === null || body === undefined) {
        try {
          body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          body = xhr.responseText || null;
        }
      }
      logResponse(method, url, xhr.status, body, durationMs);

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body ?? {});
      } else {
        const backendMessage = body && typeof body === "object" ? body.message || body.error : body;
        reject(new ApiError(xhr.status, friendlyMessage(xhr.status, backendMessage), body));
      }
    };

    xhr.onerror = () => {
      logNetworkFailure(method, url, new Error("XHR network error"));
      reject(new ApiError(0, `Could not reach the backend at ${url}. Is it running, and does it allow CORS from this origin?`, null));
    };
    xhr.onabort = () => reject(new ApiError(0, "Upload cancelled.", null));

    if (signal) {
      if (signal.aborted) {
        xhr.abort();
        return;
      }
      signal.addEventListener("abort", () => xhr.abort());
    }

    xhr.send(formData);
  });
}
