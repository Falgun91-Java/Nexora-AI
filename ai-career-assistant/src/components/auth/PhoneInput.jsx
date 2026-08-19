import { forwardRef } from "react";

// Strips anything the user pastes down to just the 10 local digits, so
// pasting "+91 98765 43210", "919876543210", or "09876543210" all land
// on the same clean "9876543210" the backend expects us to prefix with +91.
export function sanitizeLocalDigits(raw) {
  let digits = (raw || "").replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length > 10) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length > 10) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** Combines the fixed +91 prefix with the 10 local digits into the exact string the backend expects. */
export function toBackendPhone(localDigits) {
  return localDigits ? `+91${localDigits}` : "";
}

const PhoneInput = forwardRef(({ error, value, onChange, onBlur, className = "", ...props }, ref) => {
  return (
    <div
      className={`flex items-center rounded-lg border bg-(--color-panel-raised) transition-all duration-150 focus-within:shadow-[0_0_0_3px_rgba(var(--color-accent-1-rgb),0.14)] ${
        error
          ? "border-(--color-danger)/50 focus-within:border-(--color-danger)/70"
          : "border-(--color-border) focus-within:border-(--color-accent-1)/55"
      } ${className}`}
    >
      {/* Fixed, non-editable +91 segment — visually a locked pill so it
          reads as permanent, not as editable text the user could delete. */}
      <span
        aria-hidden="true"
        className="flex h-11 shrink-0 select-none items-center gap-1 rounded-l-lg border-r border-(--color-border) bg-(--color-panel-overlay) pl-3.5 pr-2.5 text-sm font-medium text-(--color-text-muted)"
      >
        🇮🇳 +91
      </span>
      <input
        ref={ref}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        placeholder="Enter 10-digit mobile"
        value={value}
        onChange={(e) => onChange(sanitizeLocalDigits(e.target.value))}
        onBlur={onBlur}
        className="h-11 w-full min-w-0 bg-transparent px-3 text-sm text-(--color-text) placeholder:text-(--color-text-faint) outline-none"
        {...props}
      />
    </div>
  );
});
PhoneInput.displayName = "PhoneInput";
export default PhoneInput;
