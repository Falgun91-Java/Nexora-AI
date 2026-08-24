/**
 * Every system prompt on the backend now returns natural-language
 * Markdown/prose (see MarkdownMessage.jsx) — but ChatMemory can still
 * contain messages written *before* that migration, when the model was
 * instructed to return a structured JSON DTO instead. Rendering that old
 * JSON text straight through MarkdownMessage just dumps raw braces/keys
 * on screen (exactly the bug seen after refreshing an old conversation).
 *
 * This is a one-time, defensive conversion — never a general JSON
 * pretty-printer for arbitrary data. It only fires when a message's
 * content is itself a complete, parseable JSON object/array; genuine
 * prose (which is the normal case going forward) is returned untouched.
 */

function humanizeKey(key) {
  const spaced = String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function headingLevel(depth) {
  return "#".repeat(Math.min(depth + 3, 6));
}

function legacyValueToMarkdown(value, depth) {
  if (value === null || value === undefined || value === "") return "";

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        item && typeof item === "object"
          ? legacyObjectToMarkdown(item, depth)
          : `- ${String(item)}`
      )
      .join("\n");
  }

  if (typeof value === "object") return legacyObjectToMarkdown(value, depth);

  return String(value);
}

function legacyObjectToMarkdown(obj, depth) {
  return Object.entries(obj)
    // Transport metadata a legacy DTO may carry — never the AI's actual
    // result content, so it's never shown as a section (same exclusion
    // StructuredResult used to apply).
    .filter(([key]) => key !== "id" && key !== "conversationId")
    .map(([key, value]) => {
      const body = legacyValueToMarkdown(value, depth + 1);
      if (!body) return "";
      return `${headingLevel(depth)} ${humanizeKey(key)}\n\n${body}`;
    })
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Returns `content` unchanged unless it's a complete JSON object/array
 * (legacy DTO-shaped storage), in which case it's converted to readable
 * Markdown. Never throws; anything that isn't valid, complete JSON is
 * treated as ordinary prose and passed through as-is.
 */
export function normalizeLegacyContent(content) {
  if (typeof content !== "string") return content ?? "";
  const trimmed = content.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return content;

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return content; // Not actually JSON — just prose that happens to start with `{`.
  }
  if (!parsed || typeof parsed !== "object") return content;

  const markdown = legacyValueToMarkdown(parsed, 0);
  return markdown || content;
}
