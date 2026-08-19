import { useCallback, useEffect, useRef, useState } from "react";
import { transcribeAudio } from "../api/voiceApi";
import { ApiError } from "../api/httpClient";
import { voiceDebugLog } from "../utils/voiceDebug";

const WAVEFORM_BARS = 24;
const MIN_LEVEL = 0.08;
// Below this, the clip is almost certainly silence/a mis-click rather
// than real speech, so we treat it as an "empty recording" instead of
// sending it to the backend.
const MIN_RECORDING_MS = 300;
const MIN_RECORDING_BYTES = 600;
// Speech recognition backends generally want 16kHz mono, not the 44.1/48kHz
// a mic defaults to for music — requested as "ideal" so browsers that can't
// honor it just fall back to their own default rather than failing.
const PREFERRED_SPEECH_SAMPLE_RATE = 16000;

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

function pickMimeType() {
  if (typeof window === "undefined" || !window.MediaRecorder?.isTypeSupported) return "";
  return MIME_CANDIDATES.find((type) => window.MediaRecorder.isTypeSupported(type)) || "";
}

/**
 * Builds getUserMedia audio constraints tuned for speech, but only for
 * constraints this browser actually reports supporting — nothing here
 * is hardcoded blindly. Falls back to `true` for a constraint whose
 * support can't be determined (older browsers without
 * getSupportedConstraints), which behaves like "ideal" and never throws
 * OverconstrainedError on its own.
 */
function buildAudioConstraints(deviceId) {
  const supported =
    typeof navigator !== "undefined" && navigator.mediaDevices?.getSupportedConstraints
      ? navigator.mediaDevices.getSupportedConstraints()
      : {};

  const constraints = {};
  if (supported.echoCancellation !== false) constraints.echoCancellation = true;
  if (supported.noiseSuppression !== false) constraints.noiseSuppression = true;
  if (supported.autoGainControl !== false) constraints.autoGainControl = true;
  if (supported.channelCount !== false) constraints.channelCount = { ideal: 1 };
  if (supported.sampleRate !== false) constraints.sampleRate = { ideal: PREFERRED_SPEECH_SAMPLE_RATE };
  if (deviceId) constraints.deviceId = { exact: deviceId };
  return constraints;
}

/**
 * Requests the mic stream, degrading the constraint set step by step if
 * the browser rejects it — this is what makes device selection "best
 * effort" rather than a hard failure when, say, a previously-selected
 * USB mic has been unplugged.
 */
async function acquireStream(deviceId) {
  const attempts = [
    buildAudioConstraints(deviceId),
    // Retry without pinning to a specific device (it may have gone away).
    deviceId ? buildAudioConstraints(undefined) : null,
    // Last resort: whatever the browser considers the default audio input.
    { audio: true },
  ].filter(Boolean);

  let lastError;
  for (const audio of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio });
    } catch (err) {
      lastError = err;
      voiceDebugLog("getUserMedia attempt failed", { constraints: audio, error: err?.name });
    }
  }
  throw lastError;
}

/**
 * Drives the full voice-input lifecycle: mic permission → recording
 * (with a live waveform derived from an AnalyserNode) → stop → upload →
 * transcript, or a friendly error at any step. Keeps all MediaRecorder /
 * AudioContext bookkeeping out of the component so PromptComposer only
 * ever sees `status` + `levels`.
 *
 * status: "idle" | "recording" | "processing"
 */
export function useVoiceRecorder({ onTranscript, onError, deviceId } = {}) {
  const [status, setStatus] = useState("idle");
  const [levels, setLevels] = useState(() => Array(WAVEFORM_BARS).fill(MIN_LEVEL));

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const abortRef = useRef(null);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const isStartingRef = useRef(false);
  const deviceIdRef = useRef(deviceId);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);

  deviceIdRef.current = deviceId;
  onTranscriptRef.current = onTranscript;
  onErrorRef.current = onError;

  // `navigator.mediaDevices` only exists in secure contexts (HTTPS, or
  // localhost). On a phone hitting the app over a plain-HTTP LAN address
  // (a common way to test on a real device) it's simply undefined, which
  // is the most common reason the mic silently "isn't available" on
  // mobile even though the same browser supports it fine over HTTPS.
  const isSecureContext = typeof window !== "undefined" && !!window.isSecureContext;
  const isSupported =
    typeof window !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof window.MediaRecorder !== "undefined";

  const stopAnalyser = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    analyserRef.current = null;
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setLevels(Array(WAVEFORM_BARS).fill(MIN_LEVEL));
  }, []);

  const releaseStream = useCallback(() => {
    // Explicit track.stop() on every track — this both frees the
    // hardware mic (so the browser's "recording" indicator turns off)
    // and guarantees the next recording starts from a clean stream
    // rather than reusing anything from a previous session.
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const teardown = useCallback(() => {
    stopAnalyser();
    releaseStream();
  }, [stopAnalyser, releaseStream]);

  const tick = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    const chunkSize = Math.max(1, Math.floor(data.length / WAVEFORM_BARS));
    const next = new Array(WAVEFORM_BARS);
    for (let i = 0; i < WAVEFORM_BARS; i++) {
      let sum = 0;
      for (let j = 0; j < chunkSize; j++) sum += data[i * chunkSize + j] || 0;
      next[i] = Math.max(MIN_LEVEL, Math.min(1, sum / chunkSize / 255));
    }
    setLevels(next);
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const handleStop = useCallback(
    async (mimeType) => {
      teardown();
      const elapsedMs = Date.now() - startedAtRef.current;

      // A cancelled recording is discarded outright — it must never
      // reach the transcription endpoint, no matter how much audio was
      // already captured before Cancel was pressed.
      if (cancelledRef.current) {
        cancelledRef.current = false;
        chunksRef.current = [];
        voiceDebugLog("recording cancelled, discarded", { elapsedMs });
        setStatus("idle");
        return;
      }

      // Build the Blob fresh from this session's chunks only, then
      // clear the buffer immediately — nothing from this recording can
      // leak into a future one, and a future one can never pick up a
      // stale Blob left behind by this one.
      const blob = new Blob(chunksRef.current, { type: mimeType || "audio/webm" });
      chunksRef.current = [];
      voiceDebugLog("recording stopped", {
        durationMs: elapsedMs,
        blobSizeBytes: blob.size,
        mimeType: mimeType || "audio/webm",
      });

      if (elapsedMs < MIN_RECORDING_MS || blob.size < MIN_RECORDING_BYTES) {
        setStatus("idle");
        onErrorRef.current?.("That recording was empty. Press the microphone and speak, then press stop.");
        return;
      }

      setStatus("processing");
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const data = await transcribeAudio(blob, { signal: controller.signal });
        const transcript = typeof data?.transcript === "string" ? data.transcript.trim() : "";
        if (!transcript) {
          onErrorRef.current?.("No speech was detected. Please try again.");
        } else {
          onTranscriptRef.current?.(transcript);
        }
      } catch (err) {
        if (err?.name === "AbortError" || cancelledRef.current) {
          cancelledRef.current = false;
          return;
        }
        const message =
          err instanceof ApiError ? err.message : "Network error while transcribing. Please check your connection and try again.";
        onErrorRef.current?.(message);
      } finally {
        abortRef.current = null;
        setStatus((current) => (current === "processing" ? "idle" : current));
      }
    },
    [teardown]
  );

  const start = useCallback(async () => {
    // Guards against duplicate recording sessions: the status check
    // covers "already recording/transcribing", and the ref covers the
    // brief async window before getUserMedia resolves and status
    // actually flips to "recording" (e.g. a rapid double-click/tap).
    if (status !== "idle" || isStartingRef.current) return;
    isStartingRef.current = true;
    cancelledRef.current = false;

    if (!isSupported) {
      const message = !isSecureContext
        ? "Voice input needs a secure (HTTPS) connection. Open this site over HTTPS to use the microphone."
        : "Voice input isn't supported in this browser. Try the latest Chrome, Edge, or Safari.";
      onErrorRef.current?.(message);
      isStartingRef.current = false;
      return;
    }

    let stream;
    try {
      // We deliberately never touch video or any output/speaker
      // device — getUserMedia({ audio }) can only ever hand back the
      // microphone the user picked via the browser's own permission
      // prompt/device settings, optionally narrowed to `deviceId` when
      // the user chose a specific mic from the selector.
      stream = await acquireStream(deviceIdRef.current);
    } catch (err) {
      voiceDebugLog("mic stream failed to start", { error: err?.name });
      if (err?.name === "NotAllowedError" || err?.name === "SecurityError") {
        onErrorRef.current?.("Microphone access was denied. Allow microphone access in your browser's site settings to use voice input.");
      } else if (err?.name === "NotFoundError" || err?.name === "OverconstrainedError") {
        onErrorRef.current?.("No microphone was found on this device.");
      } else {
        onErrorRef.current?.("Couldn't access the microphone. Please try again.");
      }
      isStartingRef.current = false;
      return;
    }

    if (status !== "idle") {
      // Lost the race with another start() (or the user cancelled)
      // while permission was pending — release this stream and bail.
      stream.getTracks().forEach((track) => track.stop());
      isStartingRef.current = false;
      return;
    }

    streamRef.current = stream;
    const track = stream.getAudioTracks()[0];
    const settings = track?.getSettings?.() || {};
    voiceDebugLog("mic stream started", {
      deviceId: settings.deviceId,
      label: track?.label,
      sampleRate: settings.sampleRate,
      channelCount: settings.channelCount,
      echoCancellation: settings.echoCancellation,
      noiseSuppression: settings.noiseSuppression,
      autoGainControl: settings.autoGainControl,
    });

    const mimeType = pickMimeType();
    voiceDebugLog("recording mimeType selected", mimeType || "(browser default)");

    let recorder;
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch {
      onErrorRef.current?.("Recording isn't supported in this browser.");
      releaseStream();
      isStartingRef.current = false;
      return;
    }

    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      voiceDebugLog("MediaRecorder onstop fired");
      handleStop(mimeType);
    };
    recorder.onerror = (event) => {
      voiceDebugLog("MediaRecorder error", event?.error?.name);
      teardown();
      setStatus("idle");
      onErrorRef.current?.("Recording failed. Please try again.");
    };

    mediaRecorderRef.current = recorder;
    startedAtRef.current = Date.now();
    recorder.start();
    setStatus("recording");
    isStartingRef.current = false;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioCtx();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      analyserRef.current = analyser;
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Waveform is a nice-to-have; recording itself still works fine
      // without it, so we don't surface this as a user-facing error.
    }
  }, [status, isSupported, isSecureContext, handleStop, releaseStream, teardown, tick]);

  const stop = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  }, []);

  /** Immediately stops/discards a recording, or aborts an in-flight transcription — nothing is ever sent to the backend. */
  const cancel = useCallback(() => {
    cancelledRef.current = true;
    abortRef.current?.abort();
    abortRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      // Let the recorder's own onstop → handleStop run so all cleanup
      // stays in one place; handleStop sees cancelledRef and discards
      // the captured audio instead of uploading it.
      mediaRecorderRef.current.stop();
    } else {
      // Already past the recording phase (cancelled mid-transcription) —
      // reset the UI immediately rather than waiting on the aborted
      // request's rejection to land; handleStop's catch will still see
      // cancelledRef and stay silent when that rejection does arrive.
      teardown();
      setStatus("idle");
    }
  }, [teardown]);

  // Release the mic and any in-flight request on unmount so nothing
  // keeps recording or uploading after the composer disappears.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.onstop = null;
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // already stopped
        }
      }
      teardown();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { status, levels, isSupported, start, stop, cancel };
}
