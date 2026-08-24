import { useEffect, useRef, useState } from "react";
import { Sparkles, Mic, Square, X, Loader2 } from "lucide-react";
import Button from "../ui/Button";
import MicDeviceMenu from "./MicDeviceMenu";
import { useVoiceRecorder } from "../../hooks/useVoiceRecorder";
import { useAudioInputDevices } from "../../hooks/useAudioInputDevices";
import { useToast } from "../ui/Toast";

export default function PromptComposer({ placeholder, onSubmit, isCode = false, disabled }) {
  const actionLabel = isCode ? "Review" : "Generate";
  const [value, setValue] = useState("");
  const [justInserted, setJustInserted] = useState(false);
  const [micTooltipVisible, setMicTooltipVisible] = useState(false);
  const textareaRef = useRef(null);
  const flashTimeoutRef = useRef(null);
  const { push } = useToast();

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, isCode ? 320 : 200)}px`;
  };

  // Voice input is only ever a way to fill this same field — the
  // transcript lands here for the user to review/edit, and the existing
  // Generate/Send button below stays the one thing that actually
  // submits. Nothing here talks to an AI API directly.
  const handleTranscript = (transcript) => {
    setValue((prev) => {
      const trimmedPrev = prev.trimEnd();
      return trimmedPrev ? `${trimmedPrev} ${transcript}` : transcript;
    });
    setJustInserted(true);
    clearTimeout(flashTimeoutRef.current);
    flashTimeoutRef.current = setTimeout(() => setJustInserted(false), 900);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      resizeTextarea();
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const handleVoiceError = (message) => push(message, "error");

  const { devices } = useAudioInputDevices();
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  // Only worth a picker once there's an actual choice — a lone entry
  // just duplicates "system default" with extra clicks.
  const micOptions = devices.length > 1 ? [{ deviceId: "", label: "System default" }, ...devices] : [];

  const recorder = useVoiceRecorder({
    onTranscript: handleTranscript,
    onError: handleVoiceError,
    deviceId: selectedDeviceId || undefined,
  });
  const isRecording = recorder.status === "recording";
  const isTranscribing = recorder.status === "processing";
  const voiceBusy = isRecording || isTranscribing;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled || voiceBusy) return;
    onSubmit(trimmed);
    setValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !isCode) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const autoGrow = (e) => {
    setValue(e.target.value);
    resizeTextarea();
  };

  const handleMicClick = () => {
    if (isRecording) recorder.stop();
    else if (!isTranscribing) recorder.start();
  };

  const handleCancel = () => recorder.cancel();

  // Ctrl+Shift+Space starts/stops voice input from anywhere on the page,
  // without a second transcription implementation — it just calls the
  // exact same handler as clicking the mic button. Guarded against
  // interfering with normal typing: if focus is on some other text
  // field (an input/textarea/contentEditable that isn't this composer's
  // own textarea), the shortcut is ignored so it never fires mid-sentence
  // in, say, a code editor elsewhere on the page.
  useEffect(() => {
    if (!recorder.isSupported) return;

    const handleKeyDown = (e) => {
      if (!e.ctrlKey || !e.shiftKey || e.code !== "Space") return;

      const active = document.activeElement;
      const isOwnTextarea = active === textareaRef.current;
      const isOtherTextField =
        active &&
        !isOwnTextarea &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable);
      if (isOtherTextField) return;

      e.preventDefault();
      if (isTranscribing) return;
      handleMicClick();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.isSupported, isRecording, isTranscribing]);

  return (
    <form
      onSubmit={handleSubmit}
      className="composer-shell relative flex min-h-[56px] w-full items-end gap-2 rounded-xl border border-(--color-border) bg-(--color-panel) p-2.5"
    >
      {isRecording && (
        <div className="mic-top-wave" aria-hidden="true">
          {recorder.levels.map((level, i) => (
            <div key={i} className="mic-top-wave-bar" style={{ height: `${Math.max(3, level * 14)}px` }} />
          ))}
        </div>
      )}
      {voiceBusy && (
        <button
          type="button"
          onClick={handleCancel}
          title="Cancel recording"
          aria-label="Cancel recording"
          className="voice-cancel-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-(--color-border) bg-(--color-panel-raised) text-(--color-text-muted) transition-colors hover:border-(--color-danger)/40 hover:bg-(--color-danger)/10 hover:text-(--color-danger) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-danger)/50 active:scale-[0.94]"
        >
          <X size={17} aria-hidden="true" />
        </button>
      )}

      <div className="flex min-h-[36px] min-w-0 flex-1 items-center overflow-hidden">
        {voiceBusy ? (
          <div
            className="voice-status-row flex h-9 w-full items-center gap-2.5 px-2 text-sm text-(--color-text-muted)"
            role="status"
            aria-live="polite"
          >
            {isRecording ? (
              <>
                <span className="mic-status-dot" aria-hidden="true" />
                <span className="truncate">Recording… speak now</span>
              </>
            ) : (
              <>
                <Loader2 className="shrink-0 animate-spin" size={16} aria-hidden="true" />
                <span className="truncate">Transcribing…</span>
              </>
            )}
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={autoGrow}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={isCode ? 6 : 1}
            aria-label="Prompt"
            className={`composer-textarea min-h-[36px] w-full resize-none bg-transparent px-2 py-1.5 text-sm text-(--color-text) placeholder:text-(--color-text-faint) focus:outline-none ${
              isCode ? "font-mono text-[13px] leading-relaxed" : ""
            } ${justInserted ? "voice-transcript-flash" : ""}`}
          />
        )}
      </div>

      {/*
        Always render the mic control, even when `recorder.isSupported`
        is false (e.g. testing over plain HTTP on a phone, where
        `navigator.mediaDevices` doesn't exist yet). Gating the whole
        block on isSupported meant the button just silently vanished on
        some mobile setups with zero feedback — now it's always visible,
        and a tap surfaces the real reason via the existing error/toast
        path (see useVoiceRecorder's start()).
      */}
      <div className="flex shrink-0 items-center gap-1.5">
        {recorder.isSupported && (
          <MicDeviceMenu
            options={micOptions}
            selectedDeviceId={selectedDeviceId}
            onSelect={setSelectedDeviceId}
            disabled={voiceBusy}
          />
        )}
        <div
          className="relative"
          onMouseEnter={() => setMicTooltipVisible(true)}
          onMouseLeave={() => setMicTooltipVisible(false)}
          onFocus={() => setMicTooltipVisible(true)}
          onBlur={() => setMicTooltipVisible(false)}
        >
          {micTooltipVisible && !isTranscribing && (
            <span className="mic-tooltip" role="tooltip">
              {isRecording ? "Stop voice input" : "Start voice input"}
              <kbd>Ctrl+Shift+Space</kbd>
            </span>
          )}
          <button
            type="button"
            onClick={handleMicClick}
            disabled={isTranscribing}
            title={isRecording ? "Stop recording" : "Voice input"}
            aria-label={isRecording ? "Stop recording (Ctrl+Shift+Space)" : "Start voice input (Ctrl+Shift+Space)"}
            aria-pressed={isRecording}
            className={`mic-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-1)/50 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.94] ${
              isRecording ? "mic-btn-recording" : "mic-btn-idle"
            } ${isTranscribing ? "border-(--color-border) bg-(--color-panel-raised) text-(--color-text-muted)" : ""}`}
          >
            {isRecording ? (
              <Square size={15} fill="currentColor" aria-hidden="true" />
            ) : isTranscribing ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Mic size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        size="md"
        icon={Sparkles}
        disabled={!value.trim() || disabled || voiceBusy}
        title={`${actionLabel} (Enter)`}
        aria-label={actionLabel}
        className="shrink-0"
      >
        <span className="hidden sm:inline">{actionLabel}</span>
      </Button>
    </form>
  );
}
