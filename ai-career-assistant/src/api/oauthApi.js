// Spring Security's OAuth2 client starts a provider login with a plain
// browser navigation to /oauth2/authorization/{registrationId} — it is not
// an API call, so it does NOT go through apiPostJson/the /api/v1 prefix,
// and no authorization code or token exchange ever happens in this file.
// The backend owns the entire OAuth2 handshake; this just points the
// browser at the right door.

const CONFIGURED_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
// In dev, VITE_API_BASE_URL is normally left blank so XHR/fetch calls can
// go through the Vite proxy (see vite.config.js) and dodge CORS. A full
// page navigation isn't a CORS-restricted request, so for OAuth we still
// want a real backend origin to redirect to — fall back to the same
// localhost:8080 the dev proxy already targets.
const BACKEND_ORIGIN = CONFIGURED_BASE || (import.meta.env.DEV ? "http://localhost:8080" : "http://localhost:8080");

/**
 * Full URL that starts Google's OAuth2 login on the existing Spring
 * Security backend, e.g. buildOAuthAuthorizationUrl("google") ->
 * "http://localhost:8080/oauth2/authorization/google".
 */
export function buildOAuthAuthorizationUrl(provider) {
  return `${BACKEND_ORIGIN}/oauth2/authorization/${provider}`;
}

/**
 * Starts Google's OAuth2 flow via a full browser redirect (never fetch/XHR).
 * Returns true if the navigation was actually kicked off, false if the
 * browser threw synchronously (e.g. blocked by a CSP/extension) so the
 * caller can immediately restore the button instead of hanging forever.
 */
export function startOAuthLogin(provider) {
  try {
    window.location.assign(buildOAuthAuthorizationUrl(provider));
    return true;
  } catch {
    return false;
  }
}
