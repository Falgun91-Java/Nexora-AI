import { Sparkles } from "lucide-react";
import MarkdownMessage from "./MarkdownMessage";
import { RESULT_CONFIGS } from "../features/resultConfigs";

/**
 * Splits a Markdown string into { preface, sections }, where each
 * section is { title, body } for every top-level (##/###) heading.
 * Headings inside fenced code blocks are ignored, so a `#` in a
 * comment inside a pasted code sample never gets treated as a split
 * point. Falls back to { preface: content, sections: [] } for content
 * with no (or only one) heading — callers should render that as plain
 * Markdown rather than a single, pointless "card".
 */
export function splitMarkdownSections(markdown) {
  const lines = (markdown || "").split("\n");
  const preface = [];
  const sections = [];
  let current = null;
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const headingMatch = !inFence && /^(#{2,3})\s+(.*)/.exec(line);
    if (headingMatch) {
      if (current) sections.push(current);
      current = { title: headingMatch[2].trim().replace(/[*_`]/g, ""), body: [] };
    } else if (current) {
      current.body.push(line);
    } else {
      preface.push(line);
    }
  }
  if (current) sections.push(current);

  return { preface: preface.join("\n").trim(), sections };
}

function normalize(str) {
  return (str || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function matchConfig(featureKey, title) {
  const config = RESULT_CONFIGS[featureKey] || [];
  const normTitle = normalize(title);
  if (!normTitle) return null;
  return config.find((c) => normTitle.includes(normalize(c.label)) || normalize(c.label).includes(normTitle)) || null;
}

const TONE_STYLES = {
  success: { color: "var(--tone-success-text)", background: "var(--tone-success-bg)" },
  warning: { color: "var(--tone-warning-text)", background: "var(--tone-warning-bg)" },
  danger: { color: "var(--tone-danger-text)", background: "var(--tone-danger-bg)" },
};
const DEFAULT_TONE_STYLE = { color: "var(--tone-accent-text)", background: "var(--tone-accent-bg)" };

/**
 * Renders a review-style response (API Review / Coding Review) as a
 * stack of clearly separated, titled cards instead of one long scroll
 * of prose — easier to scan on a small screen, no horizontal overflow
 * (each card is full-width and block-level; only code blocks inside a
 * card scroll horizontally, via MarkdownMessage's own <pre> handling).
 *
 * The backend never returns structured DTO fields for these features
 * (see MarkdownMessage's header comment) — only Markdown. So sections
 * are derived by splitting on the model's own headings, matched
 * best-effort against RESULT_CONFIGS for an icon/tone; an unmatched
 * heading still renders as a card, just with a neutral icon. Content
 * with fewer than 2 headings (e.g. a short answer, or the very start
 * of a stream before any heading has arrived yet) falls back to plain
 * MarkdownMessage so nothing is ever wrapped in a single pointless box.
 */
export default function SectionedMarkdown({ content, featureKey, isCode, isStreaming }) {
  const { preface, sections } = splitMarkdownSections(content);

  if (sections.length < 2) {
    return <MarkdownMessage content={content} isCode={isCode} isStreaming={isStreaming} />;
  }

  return (
    <div className="space-y-3">
      {preface && <MarkdownMessage content={preface} isCode={isCode} />}
      {sections.map((section, index) => {
        const cfg = matchConfig(featureKey, section.title);
        const Icon = cfg?.icon || Sparkles;
        const toneStyle = (cfg?.tone && TONE_STYLES[cfg.tone]) || DEFAULT_TONE_STYLE;
        const isLastSection = isStreaming && index === sections.length - 1;
        const body = section.body.join("\n").trim();
        if (!body) return null;

        return (
          <div
            key={`${section.title}-${index}`}
            className="animate-fade-in-up overflow-hidden rounded-xl border border-(--color-border) bg-(--color-panel)"
          >
            <div className="flex items-center gap-2 border-b border-(--color-border) bg-(--color-panel-raised) px-3.5 py-2.5">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                style={toneStyle}
              >
                <Icon size={13} />
              </span>
              <h4 className="min-w-0 flex-1 truncate text-[13px] font-semibold text-(--color-text)">
                {section.title}
              </h4>
            </div>
            <div className="px-3.5 py-3">
              <MarkdownMessage content={body} isCode={isCode} isStreaming={isLastSection} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
