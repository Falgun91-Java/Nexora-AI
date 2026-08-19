import { forwardRef } from "react";

// Shared input chrome for the auth forms — reuses the same border/bg/focus
// tokens as the rest of the app (see .composer-shell in index.css) instead
// of inventing a separate authentication design system.
const AuthInput = forwardRef(({ error, className = "", icon: Icon, ...props }, ref) => {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border bg-(--color-panel-raised) px-3.5 h-11 transition-all duration-150 focus-within:shadow-[0_0_0_3px_rgba(var(--color-accent-1-rgb),0.14)] ${
        error
          ? "border-(--color-danger)/50 focus-within:border-(--color-danger)/70"
          : "border-(--color-border) focus-within:border-(--color-accent-1)/55"
      } ${className}`}
    >
      {Icon ? <Icon size={16} className="shrink-0 text-(--color-text-faint)" aria-hidden="true" /> : null}
      <input
        ref={ref}
        className="w-full min-w-0 bg-transparent text-sm text-(--color-text) placeholder:text-(--color-text-faint) outline-none"
        {...props}
      />
    </div>
  );
});
AuthInput.displayName = "AuthInput";
export default AuthInput;
