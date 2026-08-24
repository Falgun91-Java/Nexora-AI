import { Sparkles } from "lucide-react";

/**
 * Feature-aware example prompts shown before the user's first message.
 * Chips wrap onto multiple compact rows at every viewport width instead
 * of horizontally scrolling — on mobile that keeps everything visible
 * inside the viewport with no side-scrolling or clipped text, while on
 * wider screens it still reads as a tidy, centered row. Same data, same
 * component, just a plain wrapping flex layout.
 */
export default function SuggestionChips({ prompts, onPick, disabled }) {
  if (!prompts || prompts.length === 0) return null;

  return (
    <div
      className="suggestion-row flex w-full flex-wrap justify-center gap-2"
      role="group"
      aria-label="Example prompts"
    >
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          disabled={disabled}
          onClick={() => onPick(prompt)}
          title={prompt}
          className="suggestion-chip inline-flex max-w-full items-center gap-1.5 rounded-full border border-(--color-border) bg-(--color-panel) px-3 py-1.5 text-left text-xs font-medium text-(--color-text-muted) transition-colors hover:border-(--color-accent-1)/40 hover:bg-(--color-panel-raised) hover:text-(--color-text) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-1)/50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3.5 sm:py-2"
        >
          <Sparkles size={12} className="shrink-0 text-(--color-accent-1)" aria-hidden="true" />
          <span className="max-w-[200px] truncate sm:max-w-[260px]">{prompt}</span>
        </button>
      ))}
    </div>
  );
}
