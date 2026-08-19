export function humanizeKey(key) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Renders any DTO field (string, array of strings, array of objects, or
 * nested object) as readable plain text — mirrors what SmartValue shows
 * on screen, so "Copy response" never leaks raw JSON to the clipboard.
 */
function valueToText(value, indent = "") {
  if (value === null || value === undefined || value === "") return "";

  if (typeof value === "string") return `${indent}${value}`;

  if (typeof value === "number" || typeof value === "boolean") return `${indent}${String(value)}`;

  if (Array.isArray(value)) {
    if (value.length === 0) return "";
    if (typeof value[0] === "string" || typeof value[0] === "number") {
      return value.map((item) => `${indent}- ${item}`).join("\n");
    }
    return value
      .map((item) => valueToText(item, indent))
      .filter(Boolean)
      .join("\n\n");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([k, v]) => {
        const label = `${indent}${humanizeKey(k)}:`;
        const isBlock = Array.isArray(v) || typeof v === "object";
        return isBlock ? `${label}\n${valueToText(v, indent + "  ")}` : `${label} ${v}`;
      })
      .join("\n");
  }

  return `${indent}${String(value)}`;
}

/**
 * Builds a full human-readable copy of a structured feature response,
 * using the same section labels shown on screen (from RESULT_CONFIGS),
 * plus any unconfigured fields as a fallback — never the raw JSON.
 */
export function resultToPlainText(config, data) {
  if (!data) return "";
  const configuredKeys = new Set(config.map((c) => c.key));
  const NON_DISPLAY_KEYS = new Set(["id"]);
  const lines = [];

  for (const { key, label } of config) {
    if (data[key] === undefined || data[key] === null || data[key] === "") continue;
    lines.push(label.toUpperCase());
    lines.push(valueToText(data[key]));
    lines.push("");
  }

  for (const key of Object.keys(data)) {
    if (configuredKeys.has(key) || NON_DISPLAY_KEYS.has(key)) continue;
    if (data[key] === undefined || data[key] === null || data[key] === "") continue;
    lines.push(humanizeKey(key).toUpperCase());
    lines.push(valueToText(data[key]));
    lines.push("");
  }

  return lines.join("\n").trim();
}
