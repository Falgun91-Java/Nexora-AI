import { useEffect, useRef, useState } from "react";
import { LogOut, AlertCircle, Camera, Loader2 } from "lucide-react";
import Avatar from "../ui/Avatar";
import Skeleton from "../ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../ui/Toast";
import { ApiError } from "../../api/httpClient";

const ACCEPTED_IMAGE_TYPES = "image/png,image/jpeg";

/**
 * Profile icon + dropdown for the currently authenticated user. Renders
 * exactly one avatar for the session (no duplicates), sourced only from
 * GET /api/v1/auths/profile and GET /api/v1/auths/profile/image — never
 * hardcoded/fake username, email, or photo. The dropdown also hosts the
 * profile photo upload control (POST /api/v1/auths/upload/image). The
 * picked file is uploaded directly — no crop/zoom step.
 */
export default function ProfileMenu() {
  const { profile, profileLoading, profileError, profileImageSrc, uploadProfileImage, logout } = useAuth();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("idle"); // idle | uploading | error
  const [previewUrl, setPreviewUrl] = useState(null);
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);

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

  // Release any local preview object URL on unmount, so a page navigation
  // mid-upload doesn't leak it.
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const username = profile?.username;
  const email = profile?.email;
  const displayName = username || (profileLoading ? null : "Account");

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    // Reset the input immediately so selecting the same file again later
    // still fires a change event.
    e.target.value = "";
    if (!file) return;
    uploadFile(file); // upload directly — no crop step
  };

  const uploadFile = async (file) => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const localPreview = URL.createObjectURL(file);
    objectUrlRef.current = localPreview;
    setPreviewUrl(localPreview);
    setUploadStatus("uploading");

    try {
      await uploadProfileImage(file);
      setUploadStatus("idle");
      push("Profile photo updated.", "success");
    } catch (err) {
      setUploadStatus("error");
      // Surface the backend's actual validation message (e.g. "Unsupported
      // file type. Please upload a JPG or PNG file!", "File size exceeds
      // the 2 MB limit...") rather than a generic hardcoded one.
      const message = err instanceof ApiError ? err.message : "Couldn't upload your photo. Please try again.";
      push(message, "error");
    } finally {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      setPreviewUrl(null);
    }
  };

  const isUploading = uploadStatus === "uploading";
  const displayedImageSrc = previewUrl || profileImageSrc;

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
          <Avatar username={username} email={email} imageSrc={displayedImageSrc} />
        )}
        <span className="hidden max-w-[140px] truncate text-sm font-medium text-(--color-text) sm:inline">
          {profileLoading ? <Skeleton className="h-3.5 w-16" /> : displayName}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="popover-solid shadow-token-lg animate-fade-in-up absolute right-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-(--color-border)"
        >
          <div className="flex items-center gap-3.5 px-4 py-4">
            <div className="relative shrink-0">
              <Avatar username={username} email={email} imageSrc={displayedImageSrc} size="xl" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                aria-label="Change profile photo"
                title="Change profile photo"
                className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-(--color-panel) bg-gradient-to-br from-(--color-accent-1) to-(--color-accent-2) text-white shadow-token-sm transition-transform hover:scale-105 disabled:opacity-70 disabled:hover:scale-100"
              >
                {isUploading ? (
                  <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Camera size={11} aria-hidden="true" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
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
