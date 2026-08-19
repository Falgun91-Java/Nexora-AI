import { apiGetJson } from "./httpClient";

// Matches the existing backend exactly: GET /api/v1/auths/profile.
// The response body is { "username": "...", "email": "..." } — callers
// must use those exact field names (no renaming to userName/name/user/etc).
export function fetchProfile(options) {
  return apiGetJson("/auths/profile", options);
}
