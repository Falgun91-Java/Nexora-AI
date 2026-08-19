import { AlertCircle } from "lucide-react";

export default function FormField({ id, label, error, children, hint }) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-(--color-text)">
        {label}
      </label>
      {typeof children === "function"
        ? children({
            id,
            "aria-invalid": !!error,
            "aria-describedby": error ? errorId : hint ? hintId : undefined,
          })
        : children}
      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-1.5 text-xs text-(--tone-danger-text) animate-fade-in-up">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          <span className="break-anywhere">{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-(--color-text-faint)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
