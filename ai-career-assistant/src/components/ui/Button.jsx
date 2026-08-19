import { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  // Solid gradient + white text/icon is guaranteed-contrast in both
  // themes (the accent tokens are always mid-to-dark saturated hues),
  // so the icon can never disappear on a theme switch. shadow-token-*
  // reads the theme's own shadow variable instead of a hardcoded
  // indigo shadow that looked wrong against the light surfaces.
  primary:
    "bg-gradient-to-r from-(--color-accent-1) to-(--color-accent-2) text-white shadow-token-sm hover:brightness-110 hover:shadow-token-md disabled:hover:brightness-100 disabled:hover:shadow-token-sm",
  secondary:
    "bg-(--color-panel-raised) text-(--color-text) border border-(--color-border) hover:border-(--color-accent-1)/40 hover:bg-(--color-panel-overlay)",
  ghost: "bg-transparent text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-panel-raised)",
  danger: "bg-transparent text-(--color-danger) border border-(--color-danger)/30 hover:bg-(--color-danger)/10",
};

const SIZES = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2",
};

const Button = forwardRef(
  ({ variant = "primary", size = "md", loading = false, disabled, className = "", children, icon: Icon, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center rounded-lg font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 active:scale-[0.98] ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
        {...props}
      >
        {loading ? <Loader2 className="animate-spin" size={16} /> : Icon ? <Icon size={16} /> : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
export default Button;
