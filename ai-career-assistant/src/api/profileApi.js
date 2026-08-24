import { apiGetJson, apiPostMultipartWithProgress, buildUrl } from "./httpClient";

// Matches the existing backend exactly: GET /api/v1/auths/profile.
// Response DTO: UserProfileDTO { username, email, imageUri } — callers
// must use those exact field names (no renaming to userName/name/user/
// photoUrl/etc).
export function fetchProfile(options) {
  return apiGetJson("/auths/profile", options);
}

// Matches the existing backend exactly: POST /api/v1/auths/upload/image,
// multipart/form-data. The multipart field name is "document" — this is
// the backend's actual @RequestParam name and must never be renamed to
// file/image/multipartFile/profileImage. Backend returns
// UserImageResponse { id, image, lastUploadedTime }, returned here as-is.
export function uploadProfileImage(file, { onProgress, signal } = {}) {
  const formData = new FormData();
  formData.append("document", file);
  return apiPostMultipartWithProgress("/auths/upload/image", formData, { onProgress, signal });
}

// GET /api/v1/auths/profile/image returns the actual image Resource, not
// JSON — this is the ONE place actual profile-photo bytes are ever
// requested from. Never fetched/parsed as JSON here — only used to build
// a URL for an <img src>.
export function profileImageResourceUrl() {
  return buildUrl("/auths/profile/image");
}

/**
 * Resolves the URL to use for the current user's profile photo <img src>.
 *
 * `UserProfileDTO.imageUri` (from GET /api/v1/auths/profile) is used only
 * as a SIGNAL that an uploaded image exists — the caller checks it's
 * truthy before ever calling this function. It is deliberately never
 * treated as a fetchable URL itself: the backend's `imageUri` value is
 * not guaranteed to be an HTTP path at all (it may be a raw filesystem
 * reference), so resolving/displaying it directly could leak or attempt
 * to load something like `C:\...\profile\Updated.png` as an <img src>,
 * which the browser can't render. Every actual image byte instead comes
 * from the dedicated GET /api/v1/auths/profile/image resource endpoint
 * (see profileImageResourceUrl above) — that's the backend's own HTTP
 * resource, always safe to point an <img> at.
 *
 * `cacheBust` (the upload response's lastUploadedTime, or Date.now()) is
 * appended as a query param so the browser re-requests the image instead
 * of serving a stale cached copy from the same URL after a replace.
 */
export function resolveProfileImageSrc(cacheBust) {
  const base = profileImageResourceUrl();
  if (!cacheBust) return base;
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}v=${encodeURIComponent(cacheBust)}`;
}

