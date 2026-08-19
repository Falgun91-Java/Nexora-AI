import { useRef } from "react";

const LENGTH = 5;

// Segmented 5-digit code entry. Kept as a single controlled string value
// (the exact "enteredOTP" the backend expects) — this component only
// changes how it's typed, never what gets sent.
export default function OtpInput({ value, onChange, onComplete, error, disabled, id }) {
  const digits = value.padEnd(LENGTH, " ").slice(0, LENGTH).split("");
  const inputsRef = useRef([]);

  function setDigitAt(index, char) {
    const next = value.split("");
    while (next.length < LENGTH) next.push("");
    next[index] = char;
    const joined = next.join("").slice(0, LENGTH);
    onChange(joined);
    return joined;
  }

  function handleChange(index, e) {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      setDigitAt(index, "");
      return;
    }
    // Handles both a single keystroke and a full paste landing in one box.
    const chars = raw.split("");
    let next = value;
    let cursor = index;
    for (const ch of chars) {
      if (cursor >= LENGTH) break;
      const nextArr = next.split("");
      while (nextArr.length < LENGTH) nextArr.push("");
      nextArr[cursor] = ch;
      next = nextArr.join("").slice(0, LENGTH);
      cursor += 1;
    }
    onChange(next);
    const focusIndex = Math.min(cursor, LENGTH - 1);
    inputsRef.current[focusIndex]?.focus();
    if (next.replace(/\s/g, "").length === LENGTH && onComplete) onComplete(next);
  }

  function handleKeyDown(index, e) {
    if (e.key === "Backspace") {
      if (digits[index].trim()) {
        setDigitAt(index, "");
      } else if (index > 0) {
        setDigitAt(index - 1, "");
        inputsRef.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    const padded = text.padEnd(LENGTH, "").slice(0, LENGTH);
    onChange(text);
    const focusIndex = Math.min(text.length, LENGTH - 1);
    inputsRef.current[focusIndex]?.focus();
    if (text.length === LENGTH && onComplete) onComplete(padded.slice(0, LENGTH));
  }

  return (
    <div
      className="flex justify-center gap-2 sm:gap-2.5"
      role="group"
      aria-label="One-time passcode"
      aria-invalid={!!error}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          id={index === 0 ? id : undefined}
          ref={(el) => (inputsRef.current[index] = el)}
          value={digit.trim()}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          aria-label={`Digit ${index + 1} of ${LENGTH}`}
          className={`otp-code-input rounded-lg border bg-(--color-panel-raised) text-center text-lg font-semibold text-(--color-text) outline-none transition-all duration-150 focus:shadow-[0_0_0_3px_rgba(var(--color-accent-1-rgb),0.14)] disabled:opacity-50 ${
            error
              ? "border-(--color-danger)/50 focus:border-(--color-danger)/70"
              : "border-(--color-border) focus:border-(--color-accent-1)/55"
          }`}
        />
      ))}
    </div>
  );
}
