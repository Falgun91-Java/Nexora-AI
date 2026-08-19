import { apiPostMultipartWithProgress } from "./httpClient";

/**
 * Transcribes a recorded voice clip to text.
 *
 *   POST /api/v1/transcribe
 *   multipart/form-data, field: audioFile
 *
 * This is an independent speech-to-text operation, not an AI feature
 * call — it is intentionally NOT scoped to a conversationId. The
 * transcript this returns is only ever used to populate the existing
 * prompt composer; the conversationId re-enters the picture later, when
 * the user reviews/edits that text and submits it through the feature's
 * normal Generate/Send flow (see FeaturePage/ResumePage).
 */
export function transcribeAudio(audioBlob, { signal } = {}) {
  const formData = new FormData();
  formData.append("audioFile", audioBlob, `voice-input.${extensionFor(audioBlob.type)}`);
  return apiPostMultipartWithProgress("/transcribe", formData, { signal });
}

function extensionFor(mimeType) {
  if (!mimeType) return "webm";
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("wav")) return "wav";
  return "webm";
}
