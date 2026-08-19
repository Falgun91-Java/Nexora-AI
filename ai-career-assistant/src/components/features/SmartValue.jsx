import { CheckCircle2 } from "lucide-react";
import Badge from "../ui/Badge";
import { humanizeKey } from "../../utils/formatResult";

/**
 * Renders an AI DTO field regardless of whether the backend sent a string,
 * a list of strings, a list of objects, or a nested object — so the UI
 * never falls back to dumping raw JSON at the user.
 */
export default function SmartValue({ value, tone }) {
  if (value === null || value === undefined || value === "") {
    return <p className="text-sm text-(--color-text-faint) italic">Nothing here yet.</p>;
  }

  if (typeof value === "string") {
    return <p className="break-anywhere text-sm leading-relaxed text-(--color-text-muted) whitespace-pre-wrap">{value}</p>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p className="text-sm text-(--color-text-faint) italic">None identified.</p>;
    }

    if (typeof value[0] === "string" || typeof value[0] === "number") {
      if (tone === "pill") {
        return (
          <div className="flex flex-wrap gap-2">
            {value.map((item, i) => (
              <Badge key={i} tone="accent">
                {String(item)}
              </Badge>
            ))}
          </div>
        );
      }
      return (
        <ul className="space-y-1.5">
          {value.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-(--color-text-muted)">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-(--color-accent-1)" />
              <span className="break-anywhere leading-relaxed">{String(item)}</span>
            </li>
          ))}
        </ul>
      );
    }

    // array of objects
    return (
      <div className="space-y-3">
        {value.map((item, i) => (
          <div key={i} className="rounded-lg border border-(--color-border) bg-(--color-panel-raised) p-3.5">
            <ObjectFields obj={item} />
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === "object") {
    return <ObjectFields obj={value} />;
  }

  return <p className="break-anywhere text-sm text-(--color-text-muted)">{String(value)}</p>;
}

function ObjectFields({ obj }) {
  const entries = Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== "");
  // Some backends don't guarantee key order in the JSON they emit, which
  // can flip Q&A pairs so the answer renders above its question. This
  // keeps every field's original relative order intact and only pins a
  // "question"-like key ahead of its accompanying "answer"-like key so
  // the pairing always reads question → answer.
  const priority = ([key]) => {
    const k = key.toLowerCase();
    if (k.includes("question")) return 0;
    if (k.includes("answer")) return 1;
    return 2;
  };
  const orderedEntries = entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => priority(a.entry) - priority(b.entry) || a.index - b.index)
    .map(({ entry }) => entry);

  return (
    <div className="space-y-2">
      {orderedEntries.map(([k, v]) => (
        <div key={k}>
          <p className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-(--color-text-faint)">{humanizeKey(k)}</p>
          {Array.isArray(v) || typeof v === "object" ? (
            <SmartValue value={v} />
          ) : (
            <p className="break-anywhere text-sm leading-relaxed text-(--color-text) whitespace-pre-wrap">{String(v)}</p>
          )}
        </div>
      ))}
    </div>
  );
}
