/**
 * Turns the raw bytes received so far from a streaming AI response into
 * safe, human-readable text to show on screen.
 *
 * The backend streams these responses via a real Spring MVC `SseEmitter`
 * (`produces = text/event-stream`). For the conversation-based features
 * (roadmap, interview, projects, coding review, API review, LinkedIn),
 * every event is a JSON-encoded `ChatStreamEvent { conversationId,
 * content }` written as an SSE `data:` frame. `extractStreamEvents`
 * below pulls those out regardless of the exact framing (SSE `data:`
 * lines, NDJSON, or a JSON array) by scanning for balanced top-level
 * `{...}` objects, so it keeps working even if that framing changes.
 *
 * Every system prompt on the backend explicitly instructs the model to
 * return natural-language prose — "Do not return JSON or DTO
 * formatting" — never a structured DTO. So the concatenated `content`
 * text is Markdown/prose, and this file's job stops at "safe text to
 * render," never at "parse this into an object." Rendering that text as
 * Markdown happens in components/chat/MarkdownMessage.jsx.
 */

/**
 * Finds every complete, top-level `{...}` object substring in `text`,
 * regardless of what separates them — comma-separated inside a JSON
 * array (Spring WebFlux's default way of serializing a streamed
 * `Flux<T>` as `application/json`), newline-delimited (NDJSON), or
 * SSE `data: {...}` lines (the `data:` prefix just sits outside any
 * `{...}` region and is naturally ignored). A trailing, not-yet-complete
 * object at the end of the buffer is correctly left out until more
 * bytes arrive.
 *
 * Properly skips over `{` / `}` characters that appear inside quoted
 * string values (e.g. a code snippet in a coding-review response) by
 * tracking string/escape state, so those never get mistaken for
 * object boundaries.
 */
function extractJsonObjects(text) {
  const objects = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escapeNext = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escapeNext) {
      escapeNext = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escapeNext = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && start !== -1) {
        objects.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return objects;
}

/**
 * Parses every complete `{ conversationId, content }` stream event out of
 * `buffer` so far — however the events are separated (JSON array, NDJSON,
 * or real SSE `data: {...}` frames; any `data:`/`event:`/`id:` framing or
 * blank-line separators just sit outside the `{...}` regions and are
 * naturally skipped by extractJsonObjects). Returns `[]` when the buffer
 * doesn't (yet) contain this shape — e.g. it's a single non-wrapped JSON
 * object, or plain text.
 *
 * The backend's exact field name for the chunk text isn't guaranteed to
 * be literally "content" (the DTO is only documented as "roughly"
 * `{ conversationId, content }`) — so rather than requiring that exact
 * key, any string-valued field on the event other than `conversationId`
 * is accepted as the chunk text (preferring an actual `content` field
 * when present). Without this, a real field-name mismatch makes every
 * event fail this check, `extractStreamEvents` returns `[]`, and the
 * caller falls back to JSON-parsing the *raw* event array as if it were
 * the final DTO — which produces an object keyed by array index
 * ("0", "1", "2", ...) instead of the real result fields.
 */
export function extractStreamEvents(buffer) {
  if (!buffer) return [];
  const candidates = extractJsonObjects(buffer);
  const events = [];
  for (const candidate of candidates) {
    try {
      const obj = JSON.parse(candidate);
      if (!obj || typeof obj !== "object") continue;
      let text = obj.content;
      if (typeof text !== "string") {
        const stringKey = Object.keys(obj).find((k) => k !== "conversationId" && typeof obj[k] === "string");
        text = stringKey ? obj[stringKey] : undefined;
      }
      if (typeof text === "string") {
        events.push({ conversationId: obj.conversationId, content: text });
      }
    } catch {
      // Malformed/incomplete object slipped past the brace-balance check —
      // never let a stray parse failure here take down the whole response,
      // just skip this one event.
    }
  }
  return events;
}

/**
 * If `buffer` contains one or more complete `{ conversationId, content }`
 * stream events, concatenates every event's `content` field back together
 * and returns that plain string. Otherwise returns `buffer` unchanged
 * (e.g. a single non-wrapped JSON object streamed as raw bytes, or
 * plain text).
 */
export function unwrapStreamedText(buffer) {
  if (!buffer) return buffer;
  const events = extractStreamEvents(buffer);
  if (events.length === 0) return buffer;
  return events.map((e) => e.content).join("");
}

/**
 * Extracts the raw Markdown/prose text out of a buffer of real SSE
 * `data:` frames that are NOT JSON-wrapped — used only by the Resume
 * Analyzer, whose backend endpoint sends each chunk as a bare string
 * (`sseEmitter.send(rawChunk)`), not a `{ conversationId, content }`
 * object like every other feature.
 *
 * Splits on the blank-line event boundary the SSE spec defines, pulls
 * out every `data:` line per event (stripping the single optional space
 * after the colon, per spec), and joins multi-line `data:` events with
 * `\n` the same way a real EventSource would. The last, possibly
 * incomplete trailing event is included too so the preview keeps
 * growing smoothly instead of freezing until each event's blank-line
 * terminator arrives.
 */
export function extractSseText(buffer) {
  if (!buffer) return "";
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  let text = "";
  for (const block of blocks) {
    const dataLines = block
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).replace(/^ /, ""));
    if (dataLines.length === 0) continue;
    const chunk = dataLines.join("\n");
    if (!chunk) continue;
    // Each `data:` block here is one whole SSE EVENT — separate from the
    // `data:` LINES *within* one event, which are correctly joined with
    // "\n" above per spec. Consecutive EVENTS were being concatenated
    // with nothing between them at all, which glues two words together
    // whenever the backend's chunk boundary doesn't itself already
    // carry the separating whitespace — e.g. one event ending in
    // "compressed" followed by another starting with "PDF" rendered as
    // "compressedPDF" (this is exactly the resume-analyzer bug report:
    // "compressedPDF", "contentwithin", "format.To ensure" are all a
    // missing space at an event boundary, not a Markdown rendering
    // issue). Insert a single space at the boundary, but only when
    // neither side already provides one, so text that already has
    // correct spacing (or an intentional newline from the multi-line
    // join above) is left untouched.
    if (text && !/\s$/.test(text) && !/^[\s,.!?;:)\]}'"’”]/.test(chunk)) {
      text += " ";
    }
    text += chunk;
  }
  return text;
}
