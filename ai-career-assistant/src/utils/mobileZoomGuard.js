/**
 * Locks pinch/double-tap zoom on touch (mobile/tablet) devices only, and
 * never touches desktop browser zoom (Ctrl/Cmd +/-, the browser's own
 * zoom controls). Those two things are handled by completely separate
 * browser mechanisms:
 *
 *  - Desktop zoom is a browser-chrome feature that reflows the whole page
 *    at a new CSS-pixel scale. It is not affected by the viewport meta
 *    tag or by `touch-action`/touch event handling at all — there is
 *    nothing in this file (or in index.html's viewport meta) that can
 *    break it, because none of it runs on non-touch input.
 *  - Mobile pinch/double-tap zoom is a *touch input* gesture. It's
 *    primarily controlled by the viewport meta tag (maximum-scale=1,
 *    user-scalable=no — see index.html) plus the CSS `touch-action`
 *    property (see index.css). This module is a small extra safety net
 *    for browsers/webviews that don't fully honor either of those.
 *
 * Every listener below is gated behind a coarse-pointer (touch) check,
 * so on a desktop/laptop with a mouse or trackpad this function is a
 * complete no-op — nothing is attached, nothing changes.
 */
export function installMobileZoomGuard() {
  if (typeof window === "undefined" || typeof document === "undefined") return () => {};

  const isTouchDevice = window.matchMedia?.("(pointer: coarse)")?.matches;
  if (!isTouchDevice) return () => {};

  // Safari on iOS fires its own non-standard gesture events for pinch,
  // separate from touch events, and some older iOS versions apply them
  // even when the viewport meta says user-scalable=no.
  const preventGesture = (event) => event.preventDefault();
  document.addEventListener("gesturestart", preventGesture, { passive: false });
  document.addEventListener("gesturechange", preventGesture, { passive: false });

  // Some mobile browsers still zoom on a fast double-tap regardless of
  // the viewport meta. Only a genuine rapid second tap (<= 300ms after
  // the first) is blocked here — a normal single tap, or two deliberate
  // taps on different elements, is never affected, so buttons/links
  // keep working exactly as before.
  let lastTouchEnd = 0;
  const preventDoubleTapZoom = (event) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
      event.preventDefault();
    }
    lastTouchEnd = now;
  };
  document.addEventListener("touchend", preventDoubleTapZoom, { passive: false });

  return () => {
    document.removeEventListener("gesturestart", preventGesture);
    document.removeEventListener("gesturechange", preventGesture);
    document.removeEventListener("touchend", preventDoubleTapZoom);
  };
}
