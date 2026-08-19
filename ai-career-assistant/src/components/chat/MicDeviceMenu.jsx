import { useEffect, useRef, useState } from "react";
import { ChevronDown, Mic, Check, Headphones, Bluetooth, Usb, Laptop } from "lucide-react";

function iconForLabel(label = "") {
  const lower = label.toLowerCase();
  if (lower.includes("bluetooth")) return Bluetooth;
  if (lower.includes("usb")) return Usb;
  if (lower.includes("headset") || lower.includes("headphone") || lower.includes("airpods") || lower.includes("earbud"))
    return Headphones;
  if (lower.includes("built-in") || lower.includes("internal") || lower.includes("macbook") || lower.includes("laptop"))
    return Laptop;
  return Mic;
}

/**
 * Lets the user pick which physical microphone to record from (laptop
 * mic, headset, Bluetooth, USB, etc.) when more than one is available.
 * Renders nothing when there's nothing to choose between — the browser's
 * own default input is always used in that case.
 */
export default function MicDeviceMenu({ options, selectedDeviceId, onSelect, disabled }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("touchstart", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("touchstart", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!options || options.length < 2) return null;

  const selectedLabel = options.find((o) => o.deviceId === selectedDeviceId)?.label || "System default";

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        title={`Microphone: ${selectedLabel}`}
        aria-label={`Choose microphone, currently ${selectedLabel}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="mic-device-btn inline-flex h-10 w-7 shrink-0 items-center justify-center rounded-lg border border-(--color-border) bg-(--color-panel-raised) text-(--color-text-faint) transition-colors hover:border-(--color-accent-1)/40 hover:text-(--color-accent-1) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-1)/50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronDown size={13} aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Available microphones"
          className="glass shadow-token-lg animate-fade-in-up absolute bottom-full right-0 z-20 mb-2 w-64 max-w-[80vw] rounded-lg border border-(--color-border) p-1"
        >
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wide text-(--color-text-faint)">
            Microphone
          </p>
          {options.map((option) => {
            const Icon = iconForLabel(option.label);
            const isActive = option.deviceId === selectedDeviceId;
            return (
              <button
                key={option.deviceId || "default"}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  onSelect(option.deviceId);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-(--color-panel-overlay) ${
                  isActive ? "text-(--color-accent-1)" : "text-(--color-text)"
                }`}
              >
                <Icon size={15} className="shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate">{option.label}</span>
                {isActive && <Check size={14} className="shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
