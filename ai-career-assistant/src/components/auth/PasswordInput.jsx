import { forwardRef, useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";

const PasswordInput = forwardRef(({ error, className = "", ...props }, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border bg-(--color-panel-raised) px-3.5 h-11 transition-all duration-150 focus-within:shadow-[0_0_0_3px_rgba(var(--color-accent-1-rgb),0.14)] ${
        error
          ? "border-(--color-danger)/50 focus-within:border-(--color-danger)/70"
          : "border-(--color-border) focus-within:border-(--color-accent-1)/55"
      } ${className}`}
    >
      <Lock size={16} className="shrink-0 text-(--color-text-faint)" aria-hidden="true" />
      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className="w-full min-w-0 bg-transparent text-sm text-(--color-text) placeholder:text-(--color-text-faint) outline-none"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="shrink-0 text-(--color-text-faint) hover:text-(--color-text) transition-colors duration-150"
      >
        <span className="relative block h-4 w-4">
          <Eye
            size={16}
            className={`absolute inset-0 transition-all duration-150 ${visible ? "opacity-0 scale-75" : "opacity-100 scale-100"}`}
          />
          <EyeOff
            size={16}
            className={`absolute inset-0 transition-all duration-150 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-75"}`}
          />
        </span>
      </button>
    </div>
  );
});
PasswordInput.displayName = "PasswordInput";
export default PasswordInput;
