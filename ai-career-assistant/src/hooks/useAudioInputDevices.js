import { useCallback, useEffect, useState } from "react";

/**
 * Lists the microphone input devices the OS/browser exposes, and keeps
 * that list current as devices are plugged/unplugged. This only ever
 * reads `kind: "audioinput"` entries — output ("audiooutput", i.e. the
 * speaker) devices never appear here, so there's no way for the voice
 * feature to accidentally record from the speaker.
 *
 * Device labels are blanked out by the browser until mic permission has
 * been granted at least once (privacy). We still surface a usable
 * generic label ("Microphone 1", "Microphone 2", ...) in that case so
 * the selector is functional even before the first recording.
 */
export function useAudioInputDevices() {
  const [devices, setDevices] = useState([]);
  const [supported] = useState(
    () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.enumerateDevices
  );

  const refresh = useCallback(async () => {
    if (!supported) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const inputs = all
        .filter((d) => d.kind === "audioinput")
        .map((d, i) => ({
          deviceId: d.deviceId,
          label: d.label?.trim() || `Microphone ${i + 1}`,
        }));
      setDevices(inputs);
    } catch {
      // Enumeration is a nice-to-have for the optional device picker;
      // recording still works against the browser/OS default mic.
    }
  }, [supported]);

  useEffect(() => {
    if (!supported) return;
    refresh();
    navigator.mediaDevices.addEventListener?.("devicechange", refresh);
    return () => navigator.mediaDevices.removeEventListener?.("devicechange", refresh);
  }, [supported, refresh]);

  return { devices, supported, refresh };
}
