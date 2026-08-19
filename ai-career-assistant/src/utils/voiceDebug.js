/**
 * Dev-only diagnostics for the voice-input pipeline, so a bad
 * transcription can be traced back to "frontend captured the wrong
 * audio" vs. "backend transcribed it wrong". Every call is a no-op in
 * production builds (import.meta.env.DEV is false), so none of this —
 * including device labels — ever reaches production logs.
 */
export function voiceDebugLog(event, details) {
  if (!import.meta.env.DEV) return;
  // eslint-disable-next-line no-console
  console.debug(`[voice-input] ${event}`, details ?? "");
}
