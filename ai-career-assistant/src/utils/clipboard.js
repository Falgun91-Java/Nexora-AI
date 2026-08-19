/**
 * Copies plain text to the clipboard, working around the mobile-browser
 * gaps in `navigator.clipboard`:
 *  - Only available in secure contexts (HTTPS/localhost) — absent
 *    entirely on plain-HTTP origins, which some mobile setups still use.
 *  - Some in-app/webview browsers expose `navigator.clipboard` but throw
 *    (or silently reject) on `writeText`, especially without a direct
 *    user gesture.
 *
 * Falls back to the legacy `document.execCommand("copy")` technique via a
 * temporary off-screen textarea, which still works in those cases. Always
 * resolves to a boolean rather than throwing, so callers can show a clear
 * success/failure state instead of nothing happening.
 */
export async function copyTextToClipboard(text) {
  const value = text ?? "";

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to the legacy fallback below.
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    // Keep it in the document (off-screen) — some mobile browsers refuse
    // to copy from a fully detached/invisible node — but out of the way
    // of layout and screen readers.
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);

    const selection = document.getSelection();
    const previousRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

    textarea.select();
    // iOS Safari ignores plain .select() on non-input elements unless the
    // selectable range is set explicitly.
    textarea.setSelectionRange(0, value.length);

    const succeeded = document.execCommand("copy");

    document.body.removeChild(textarea);
    if (previousRange && selection) {
      selection.removeAllRanges();
      selection.addRange(previousRange);
    }

    return succeeded;
  } catch {
    return false;
  }
}
