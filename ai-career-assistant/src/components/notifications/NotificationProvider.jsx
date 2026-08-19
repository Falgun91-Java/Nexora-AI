import { createContext, useCallback, useContext, useRef, useState } from "react";
import AppNotification from "./AppNotification";

const NotificationContext = createContext(null);

const DEFAULT_DURATION = { success: 4500, info: 4500, warning: 6000, error: 6500 };
const EXIT_ANIMATION_MS = 220;

// One reusable notification system for the whole OTP / password-recovery
// flow (success, error, warning, validation, rate-limit, expiry, mismatch,
// account-not-found, network failures — all funnel through the same
// component). Renders as a stacked, non-blocking corner toast so it never
// covers the form the person is filling in.
export function NotificationProvider({ children }) {
  const [items, setItems] = useState([]);
  const timers = useRef(new Map());

  const remove = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setItems((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const dismiss = useCallback(
    (id) => {
      // Mark as leaving first so it can play its exit animation, then
      // actually remove it from the list once that animation finishes.
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, leaving: true } : n)));
      setTimeout(() => remove(id), EXIT_ANIMATION_MS);
    },
    [remove]
  );

  const notify = useCallback(
    ({ type = "info", title, message, duration }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setItems((prev) => [...prev, { id, type, title, message, leaving: false }]);
      const ms = duration ?? DEFAULT_DURATION[type] ?? 5000;
      if (ms > 0) {
        const timer = setTimeout(() => dismiss(id), ms);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  const success = useCallback((title, message, duration) => notify({ type: "success", title, message, duration }), [notify]);
  const error = useCallback((title, message, duration) => notify({ type: "error", title, message, duration }), [notify]);
  const warning = useCallback((title, message, duration) => notify({ type: "warning", title, message, duration }), [notify]);
  const info = useCallback((title, message, duration) => notify({ type: "info", title, message, duration }), [notify]);

  return (
    <NotificationContext.Provider value={{ notify, success, error, warning, info, dismiss }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-96"
        aria-live="polite"
      >
        {items.map((n) => (
          <AppNotification
            key={n.id}
            type={n.type}
            title={n.title}
            message={n.message}
            leaving={n.leaving}
            onDismiss={() => dismiss(n.id)}
          />
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within a NotificationProvider");
  return ctx;
}
