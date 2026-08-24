import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders a single AI response as clean, professional Markdown/prose.
 *
 * The backend's system prompts explicitly instruct the model to return
 * natural-language text ("Do not return JSON or DTO formatting") for
 * every AI feature (roadmap, interview, projects, coding review, API
 * review, LinkedIn, resume). This component is the one place that text
 * gets turned into readable UI — headings, bullets, numbered steps, code
 * blocks, tables, bold/italic — using the actual Markdown the model
 * produces, never a field-mapped DTO layout.
 *
 * `isStreaming` shows a soft blinking caret at the very end of the
 * rendered content while more chunks are still arriving, and removes it
 * the moment the real backend stream completes — no artificial timers.
 */
export default function MarkdownMessage({ content, isStreaming = false, isCode = false }) {
  if (!content) return null;

  return (
    <div
      className={`break-anywhere text-sm leading-relaxed text-(--color-text) [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 ${
        isCode ? "space-y-3" : "space-y-3"
      }`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h3 className="mt-4 text-base font-semibold text-(--color-text)">{children}</h3>,
          h2: ({ children }) => <h3 className="mt-4 text-[15px] font-semibold text-(--color-text)">{children}</h3>,
          h3: ({ children }) => <h4 className="mt-3 text-sm font-semibold text-(--color-text)">{children}</h4>,
          h4: ({ children }) => <h4 className="mt-3 text-sm font-semibold text-(--color-text)">{children}</h4>,
          p: ({ children }) => <p className="text-sm leading-relaxed text-(--color-text) whitespace-pre-wrap">{children}</p>,
          ul: ({ children }) => <ul className="ml-4 list-disc space-y-1.5 text-sm text-(--color-text) marker:text-(--color-text-faint)">{children}</ul>,
          ol: ({ children }) => <ol className="ml-4 list-decimal space-y-1.5 text-sm text-(--color-text) marker:text-(--color-text-faint)">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed pl-1">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-(--color-text)">{children}</strong>,
          em: ({ children }) => <em className="italic text-(--color-text)">{children}</em>,
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-(--color-accent-1-strong) underline underline-offset-2 hover:text-(--color-accent-1)"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-(--color-accent-1) pl-3 text-(--color-text-muted) italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="border-(--color-border)" />,
          code: ({ inline, children, className }) =>
            inline ? (
              <code className="break-anywhere rounded bg-(--color-panel-raised) px-1.5 py-0.5 font-mono text-[13px] text-(--color-accent-1-strong)">
                {children}
              </code>
            ) : (
              <code className={`block whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed ${className || ""}`}>
                {children}
              </code>
            ),
          // whitespace-pre-wrap + break-words means a long line wraps onto
          // the next line instead of being clipped past the bubble's edge
          // (the "cut off mid-line, no visible scrollbar" look on Coding
          // Review / API Review). overflow-x-auto stays on as a fallback
          // for the rare single unbroken token that still can't wrap.
          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-lg border border-(--color-border) bg-(--color-panel-raised) p-3.5">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto rounded-lg border border-(--color-border)">
              <table className="w-full border-collapse text-left text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-(--color-panel-raised)">{children}</thead>,
          th: ({ children }) => (
            <th className="border-b border-(--color-border) px-3 py-2 text-xs font-semibold uppercase tracking-wide text-(--color-text-faint)">
              {children}
            </th>
          ),
          td: ({ children }) => <td className="border-b border-(--color-border) px-3 py-2 align-top">{children}</td>,
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && <span className="stream-cursor" aria-hidden="true" />}
    </div>
  );
}
