import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const ICONS = { success: CheckCircle2, error: XCircle, info: Info };
const TONE_VARS = {
  success: { text: "var(--tone-success-text)", border: "var(--tone-success-border)" },
  error: { text: "var(--tone-danger-text)", border: "var(--tone-danger-border)" },
  info: { text: "var(--tone-info-text)", border: "var(--tone-info-border)" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, type = "info", duration = 4000) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ push, dismiss }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm">
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          const tone = TONE_VARS[t.type] || TONE_VARS.info;
          return (
            <div
              key={t.id}
              role="status"
              className="glass animate-fade-in-up shadow-token-lg flex items-start gap-2.5 rounded-lg border px-4 py-3"
              style={{ borderColor: tone.border }}
            >
              <Icon size={18} className="mt-0.5 shrink-0" style={{ color: tone.text }} />
              <p className="break-anywhere text-sm text-(--color-text) flex-1">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="text-(--color-text-faint) hover:text-(--color-text) transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
