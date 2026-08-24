import { logRequest, logResponse, logNetworkFailure } from "./apiLogger";
import { unwrapStreamedText, extractStreamEvents } from "../utils/streamParser";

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

function parseTextBody(text, contentType) {
  if (!text) return null;
  if ((contentType || "").includes("application/json")) {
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
  return parseTextBody(text, response.headers.get("content-type"));
}

/**
 * Resolves a backend-provided reference (e.g. UserProfileDTO.imageUri) into
 * a URL usable directly as an <img src>. An absolute URL passes through
 * unchanged; a relative path is resolved against the same backend origin
 * every other request in this file uses (BASE_URL — empty in dev, where
 * the Vite proxy already forwards same-origin requests to the backend; the
 * real backend origin in a production build). This never invents or
 * reconstructs a path — it only anchors whatever the backend returned.
 */
export function resolveApiUrl(uriOrPath) {
  if (!uriOrPath) return null;
  if (/^(https?:)?\/\//i.test(uriOrPath)) return uriOrPath;
  return BASE_URL ? `${BASE_URL}${uriOrPath}` : uriOrPath;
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

/**
 * Streaming variant of apiPostJson, used by every conversation-based AI
 * feature endpoint (roadmap, interview, projects, coding review, API
 * review, LinkedIn summary) so the response can render progressively
 * instead of only appearing once the whole body has arrived. These
 * endpoints are backed by a real Spring MVC SseEmitter
 * (`text/event-stream`) on the backend, so the HTTP response arrives as
 * genuine SSE frames — this reads it that way on the frontend.
 *
 * IMPORTANT — return shape: this resolves to `{ data, conversationId }`,
 * where `data` is the final concatenated Markdown/prose text (every
 * backend system prompt explicitly returns natural language, never
 * JSON/DTO formatting — see utils/streamParser.js) and `conversationId`
 * is the id the backend assigned to this conversation, read directly
 * off the SSE events' `{ conversationId, content }` shape. The
 * conversationId is transport metadata carried on every stream event,
 * never part of the text content itself, so it must be read this way.
 *
 * `options.onChunk(rawBufferSoFar)` is called every time new bytes
 * arrive, for a caller that wants to show a live preview (see
 * utils/streamParser.js's unwrapStreamedText to turn that raw buffer
 * into the Markdown text streamed so far).
 *
 * `options.onConversationId(id)` is called exactly once, the moment
 * the conversationId first appears on an SSE event — i.e. as soon as
 * the backend has created the conversation, not after the whole
 * stream finishes. Callers should use this to register the id
 * immediately so a second message sent before the first stream
 * finishes (or a page state read in between) never re-sends `id:
 * null` and causes the backend to spawn a duplicate conversation.
 */
export async function apiPostJsonStream(path, body, options = {}) {
  const { onChunk, onConversationId, signal } = options;
  const url = buildUrl(path);
  const method = "POST";
  logRequest(method, url, body);
  const startedAt = performance.now();

  let response;
  try {
    response = await fetch(url, {
      method,
      // Accept must be text/event-stream to match the backend's
      // @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE) — with
      // Accept: application/json Spring rejects the request with a 406
      // Not Acceptable before any streaming ever happens.
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    logNetworkFailure(method, url, err);
    if (err?.name === "AbortError") throw err;
    throw new ApiError(
      0,
      `Could not reach the backend at ${url}. Is it running, and does it allow CORS from this origin?`,
      err?.message
    );
  }

  // No readable stream available (unsupported browser, or a body-less
  // response) — fall back to the exact non-streaming read so behavior
  // is never worse than apiPostJson, just without the live preview.
  if (!response.body || !response.body.getReader) {
    const fallbackBody = await parseBody(response);
    const durationMs = Math.round(performance.now() - startedAt);
    logResponse(method, url, response.status, fallbackBody, durationMs);
    if (!response.ok) {
      const backendMessage =
        fallbackBody && typeof fallbackBody === "object" ? fallbackBody.message || fallbackBody.error : fallbackBody;
      throw new ApiError(response.status, friendlyMessage(response.status, backendMessage), fallbackBody);
    }
    // No stream to read events off of here, so the only place a
    // conversationId could come from is the body itself, on the off
    // chance this backend/browser combo ever hits this fallback path.
    // The body itself is still plain text/Markdown, never a DTO — see
    // the docstring above — so it's returned as-is, not parsed as JSON.
    const fallbackConversationId =
      fallbackBody && typeof fallbackBody === "object" ? fallbackBody.conversationId ?? fallbackBody.id ?? null : null;
    if (fallbackConversationId != null) onConversationId?.(fallbackConversationId);
    return { data: fallbackBody, conversationId: fallbackConversationId };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let rawBuffer = "";
  // Every SSE event on this response carries the same conversationId (this
  // fetch is scoped to a single conversation's request/response). If a
  // later event ever reports a different id, that's stream corruption —
  // never silently merge content from two conversations into one message.
  let streamConversationId = null;

  while (true) {
    let chunk;
    try {
      chunk = await reader.read();
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      logNetworkFailure(method, url, err);
      throw new ApiError(0, `Lost connection to the backend at ${url} while streaming the response.`, err?.message);
    }
    if (chunk.done) break;
    rawBuffer += decoder.decode(chunk.value, { stream: true });
    // Only surface a live preview while the response looks successful —
    // an in-progress error body is backend diagnostic text, not AI
    // content, and shouldn't be typed out to the user.
    if (response.ok) {
      for (const event of extractStreamEvents(rawBuffer)) {
        if (event.conversationId === undefined || event.conversationId === null) continue;
        if (streamConversationId === null) {
          streamConversationId = event.conversationId;
          // Fire the moment the id is known — do not wait for the
          // stream to finish. This is what lets a brand-new
          // conversation's id become the "active" one immediately.
          onConversationId?.(streamConversationId);
        } else if (String(streamConversationId) !== String(event.conversationId)) {
          await reader.cancel().catch(() => {});
          throw new ApiError(
            0,
            "The streamed response switched conversations mid-way. Please retry.",
            { expected: streamConversationId, received: event.conversationId }
          );
        }
      }
      onChunk?.(rawBuffer);
    }
  }
  rawBuffer += decoder.decode();

  // Final text — the concatenated `content` chunks, exactly as the model
  // streamed them. Never parsed as JSON: every system prompt on the
  // backend explicitly returns natural-language Markdown/prose, not a
  // DTO (see utils/streamParser.js's file-level comment).
  const finalText = unwrapStreamedText(rawBuffer);
  const durationMs = Math.round(performance.now() - startedAt);
  logResponse(method, url, response.status, finalText, durationMs);

  if (!response.ok) {
    throw new ApiError(response.status, friendlyMessage(response.status, finalText), finalText);
  }

  return { data: finalText, conversationId: streamConversationId };
}

/**
 * Multipart upload + JSON-wrapped SSE stream, used by the Resume Analyzer
 * now that it participates in the same conversation/ChatMemory lifecycle
 * as every other feature (POST /api/v1/resume/analyzer/{conversationId},
 * events shaped `{ conversationId, content }` — see resumeApi.js). Mirrors
 * apiPostJsonStream's event parsing/validation (extractStreamEvents,
 * onConversationId firing once, mismatch detection) but stays on XHR (like
 * apiPostMultipartWithProgress) since fetch has no upload-progress event
 * and this endpoint is still a multipart request.
 *
 * `xhr.responseText` (unlike a fetch reader's per-chunk bytes) already
 * contains the FULL response received so far on every `onprogress` tick,
 * so `extractStreamEvents`/`unwrapStreamedText` are simply re-run against
 * the whole buffer each time — naturally idempotent, and re-validates
 * conversation identity across the complete event history every tick.
 *
 * Resolves with `{ data, conversationId }`, exactly like apiPostJsonStream.
 */
export function apiPostMultipartJsonStream(path, formData, { onProgress, onChunk, onConversationId, signal } = {}) {
  const url = buildUrl(path);
  const method = "POST";
  logRequest(method, url, formData);
  const startedAt = performance.now();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.responseType = "text";
    xhr.setRequestHeader("Accept", "text/event-stream");

    let streamConversationId = null;
    let settled = false;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    // Re-checks conversation identity across the FULL buffer so far.
    // Returns true if a mismatch was found (and the request was aborted +
    // rejected), so callers can bail out immediately.
    const validateBuffer = (rawBuffer) => {
      for (const event of extractStreamEvents(rawBuffer)) {
        if (event.conversationId === undefined || event.conversationId === null) continue;
        if (streamConversationId === null) {
          streamConversationId = event.conversationId;
          // Fire the moment the id is known — do not wait for the upload
          // to finish. Lets a brand-new Resume conversation's id become
          // "active" immediately, same as every other feature.
          onConversationId?.(streamConversationId);
        } else if (String(streamConversationId) !== String(event.conversationId)) {
          settled = true;
          xhr.abort();
          reject(
            new ApiError(
              0,
              "The streamed response switched conversations mid-way. Please retry.",
              { expected: streamConversationId, received: event.conversationId }
            )
          );
          return true;
        }
      }
      return false;
    };

    xhr.onprogress = () => {
      if (settled) return;
      const rawBuffer = xhr.responseText || "";
      if (validateBuffer(rawBuffer)) return;
      onChunk?.(unwrapStreamedText(rawBuffer));
    };

    xhr.onload = () => {
      if (settled) return;
      const durationMs = Math.round(performance.now() - startedAt);
      const rawText = xhr.responseText || "";
      logResponse(method, url, xhr.status, rawText, durationMs);

      if (xhr.status >= 200 && xhr.status < 300) {
        if (validateBuffer(rawText)) return; // already rejected above
        const finalText = unwrapStreamedText(rawText);
        settled = true;
        resolve({ data: finalText, conversationId: streamConversationId });
      } else {
        settled = true;
        const backendMessage = (() => {
          if (!rawText) return null;
          try {
            const parsed = JSON.parse(rawText);
            return (parsed && typeof parsed === "object" && (parsed.message || parsed.error)) || rawText;
          } catch {
            return rawText;
          }
        })();
        reject(new ApiError(xhr.status, friendlyMessage(xhr.status, backendMessage), rawText));
      }
    };

    xhr.onerror = () => {
      if (settled) return;
      settled = true;
      logNetworkFailure(method, url, new Error("XHR network error"));
      reject(new ApiError(0, `Could not reach the backend at ${url}. Is it running, and does it allow CORS from this origin?`, null));
    };
    xhr.onabort = () => {
      if (settled) return;
      settled = true;
      reject(new ApiError(0, "Upload cancelled.", null));
    };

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

/**
 * Streaming variant of apiPostMultipartWithProgress, used only by the
 * Resume Analyzer. That endpoint's request is unchanged (multipart
 * upload, unrelated to the conversation/ChatMemory flow), but its
 * response is a real `text/event-stream` of bare-string SSE chunks
 * (`sseEmitter.send(rawChunk)` on the backend — no `{ conversationId,
 * content }` wrapper, since Resume Analyzer never gets a conversation
 * id). Fetch has no upload-progress event, so this stays on XHR (like
 * apiPostMultipartWithProgress) for `xhr.upload.onprogress`, and adds
 * `xhr.onprogress` (a *download*-side event, fired as response bytes
 * arrive) to read `xhr.responseText` progressively — that only works
 * with `responseType: "text"` (or the default ""), never `"json"`.
 *
 * `options.onChunk(rawBufferSoFar)` fires on every response-progress
 * tick; run it through utils/streamParser.js's extractSseText to get
 * the Markdown/prose streamed so far. Resolves with the full extracted
 * text once the upload+response cycle completes.
 */
export function apiPostMultipartStream(path, formData, { onProgress, onChunk, signal } = {}) {
  const url = buildUrl(path);
  const method = "POST";
  logRequest(method, url, formData);
  const startedAt = performance.now();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    // Must stay text (not "json") so responseText is readable mid-stream.
    xhr.responseType = "text";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onprogress = () => {
      onChunk?.(xhr.responseText || "");
    };

    xhr.onload = () => {
      const durationMs = Math.round(performance.now() - startedAt);
      const rawText = xhr.responseText || "";
      logResponse(method, url, xhr.status, rawText, durationMs);

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(rawText);
      } else {
        reject(new ApiError(xhr.status, friendlyMessage(xhr.status, rawText), rawText));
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
