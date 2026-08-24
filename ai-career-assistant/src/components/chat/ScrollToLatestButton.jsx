import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

// How far (in px) the user has to scroll away from the bottom before the
// button appears. Small enough that it doesn't flicker in in as soon as
// a new line wraps, big enough that "basically at the bottom" never shows it.
const AWAY_FROM_BOTTOM_THRESHOLD = 160;

/**
 * Floating "scroll to latest" affordance for a scrollable chat container.
 * One reusable component shared by every feature's chat (see FeaturePage),
 * so there's a single implementation instead of one per feature. It reads
 * and drives `containerRef` directly — the actual scrollable element for
 * whichever conversation is currently mounted — rather than the page/window,
 * so it always targets the active conversation's own scroll position.
 *
 * Visibility is derived purely from the container's live scroll metrics
 * (scrollHeight/scrollTop/clientHeight) on scroll/resize events and after
 * message-count changes — no polling timers involved.
 */
export default function ScrollToLatestButton({ containerRef, watch }) {
  const [visible, setVisible] = useState(false);

  const checkPosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setVisible(distanceFromBottom > AWAY_FROM_BOTTOM_THRESHOLD);
  }, [containerRef]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    checkPosition();
    el.addEventListener("scroll", checkPosition, { passive: true });
    window.addEventListener("resize", checkPosition);
    return () => {
      el.removeEventListener("scroll", checkPosition);
      window.removeEventListener("resize", checkPosition);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkPosition, watch]);

  const scrollToLatest = () => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={scrollToLatest}
      title="Scroll to latest"
      aria-label="Scroll to latest message"
      className="scroll-latest-btn"
    >
      <ChevronDown size={18} aria-hidden="true" />
    </button>
  );
}
