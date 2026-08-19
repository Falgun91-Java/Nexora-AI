import { useEffect, useRef, useState } from "react";
import { LogOut, AlertCircle } from "lucide-react";
import Avatar from "../ui/Avatar";
import Skeleton from "../ui/Skeleton";
import { useAuth } from "../../context/AuthContext";

/**
 * Profile icon + dropdown for the currently authenticated user. Renders
 * exactly one avatar for the session (no duplicates), sourced only from
 * GET /api/v1/auths/profile — never hardcoded/fake username or email.
 */
export default function ProfileMenu() {
  const { profile, profileLoading, profileError, logout } = useAuth();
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

  const username = profile?.username;
  const email = profile?.email;
  const displayName = username || (profileLoading ? null : "Account");

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={username ? `Open profile menu for ${username}` : "Open profile menu"}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1 transition-colors hover:bg-(--color-panel-raised) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-1)/50 sm:pr-2.5"
      >
        {profileLoading ? (
          <Skeleton className="h-9 w-9 rounded-full" />
        ) : (
          <Avatar username={username} email={email} />
        )}
        <span className="hidden max-w-[140px] truncate text-sm font-medium text-(--color-text) sm:inline">
          {profileLoading ? <Skeleton className="h-3.5 w-16" /> : displayName}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="popover-solid shadow-token-lg animate-fade-in-up absolute right-0 top-full z-20 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-(--color-border)"
        >
          <div className="flex items-center gap-3 px-3.5 py-3">
            <Avatar username={username} email={email} size="lg" />
            <div className="min-w-0 flex-1">
              {profileError ? (
                <div className="flex items-center gap-1.5 text-sm text-(--color-danger)">
                  <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">Couldn't load profile</span>
                </div>
              ) : (
                <>
                  <p className="truncate text-sm font-semibold text-(--color-text)">
                    {username || "—"}
                  </p>
                  <p className="truncate text-xs text-(--color-text-muted)">{email || "—"}</p>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-(--color-border) p-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-(--color-danger) transition-colors hover:bg-(--tone-danger-bg)"
            >
              <LogOut size={15} className="shrink-0" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
