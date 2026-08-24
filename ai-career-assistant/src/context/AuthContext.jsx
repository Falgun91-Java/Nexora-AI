import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { signUp as signUpRequest, signIn as signInRequest, fetchConversations as fetchConversationsRequest } from "../api/authApi";
import {
  fetchProfile as fetchProfileRequest,
  uploadProfileImage as uploadProfileImageRequest,
  resolveProfileImageSrc,
} from "../api/profileApi";
import { ApiError } from "../api/httpClient";
import { OAUTH_PROVIDER_STORAGE_KEY } from "../components/auth/SocialAuthButton";

const AuthContext = createContext(null);

const USER_STORAGE_KEY = "aica.auth.user";
const TOKEN_STORAGE_KEY = "aica.auth.token";
const IMAGE_VERSION_STORAGE_KEY = "aica.auth.imageVersion";

function readStoredImageVersion() {
  try {
    return localStorage.getItem(IMAGE_VERSION_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

// The backend contract for /auths/login only guarantees a professional
// success message — it does not guarantee a token field, and the frontend
// must not assume one exists. If the response body does happen to include
// a token under one of these common names, we hold onto it so authenticated
// requests can use it later; if not, we simply don't store anything.
const TOKEN_KEYS = ["token", "accessToken", "jwt", "authToken"];

function extractToken(body) {
  if (!body || typeof body !== "object") return null;
  for (const key of TOKEN_KEYS) {
    if (typeof body[key] === "string" && body[key]) return body[key];
  }
  return null;
}

function extractUser(body) {
  if (!body || typeof body !== "object") return null;
  // Prefer a nested user object if the backend wraps it that way; otherwise
  // fall back to the top-level fields the signup/login responses document.
  const source = body.user && typeof body.user === "object" ? body.user : body;
  const { userName, email, phoneNumber } = source;
  if (!userName && !email) return null;
  return { userName, email, phoneNumber };
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// The existing-user branch of OAuth2SuccessHandler is a full browser
// redirect straight to the bare frontend origin (http://localhost:5173) —
// by design, per the backend contract, it carries no token/email/user
// query params at all. Spring Security already authenticated the browser
// for that request via its own session; there is simply nothing in the
// URL for the SPA to read.
//
// SignIn sets a sessionStorage marker immediately before leaving for
// Google (see OAUTH_PROVIDER_STORAGE_KEY). sessionStorage — unlike
// component state — survives the full-page round trip to Google and
// back, so it's the only signal the SPA has on reboot. We only trust it
// when the browser lands back somewhere other than /login or /signup:
// those are exactly where a failed or not-yet-registered attempt is
// redirected instead (see SignIn's `?error=` handling and SignUp's
// `?oauth=google` handling), so by elimination, landing anywhere else
// with the marker still set means the backend found an existing user
// and sent the browser home. This never guesses at business data (the
// backend already made the existsByEmail() decision) — it only relays
// that decision to the SPA's own client-side route guard.
function isAuthFlowPath(pathname) {
  return pathname.startsWith("/login") || pathname.startsWith("/signup");
}

function consumePendingGoogleSession() {
  try {
    if (sessionStorage.getItem(OAUTH_PROVIDER_STORAGE_KEY) !== "google") return null;
    if (isAuthFlowPath(window.location.pathname)) return null;
    sessionStorage.removeItem(OAUTH_PROVIDER_STORAGE_KEY);
    const googleUser = { authProvider: "google" };
    try {
      // Persist like any other session so a refresh on the app doesn't
      // bounce the person back to /login.
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(googleUser));
    } catch {
      // storage unavailable — session still works for this tab/load
    }
    return googleUser;
  } catch {
    return null;
  }
}

function readInitialUser() {
  return readStoredUser() || consumePendingGoogleSession();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readInitialUser);

  // The real authenticated-user profile (GET /api/v1/auths/profile), kept
  // separate from `user` (which only reflects what signup/login happened
  // to echo back, per the comments above). Field names are left exactly
  // as the backend sends them — { username, email } — never renamed.
  const [profile, setProfile] = useState(null);
  const [profileStatus, setProfileStatus] = useState("idle"); // idle | loading | success | error
  const profileRequestId = useRef(0);

  // Cache-busting token for the profile image URL. Set to the upload
  // response's lastUploadedTime the moment a photo upload succeeds, so
  // every <img> pointed at the profile image URL reloads immediately
  // instead of showing a browser-cached copy at the same URL. Persisted to
  // localStorage (not just in-memory state) — the backend's imageUri is
  // typically a stable per-user URL, so without this the cache-busting
  // query param would vanish on every refresh and the browser could keep
  // serving whatever copy of that URL it cached before the most recent
  // upload. Cleared on logout.
  const [imageVersion, setImageVersion] = useState(readStoredImageVersion);

  // Raw list of the authenticated user's conversation records, as returned
  // by GET /api/v1/auths/conversation — [{ id, userPrompt }, ...]. This is
  // the backend's source of truth for "which conversations belong to this
  // user", independent of (and not yet reconciled with) the per-feature
  // conversation state in ConversationContext. Deliberately kept as a flat
  // list here for now — no feature attribution, no UI wiring — since
  // nothing in the response ties an id back to a specific feature.
  const [conversations, setConversations] = useState([]);
  const [conversationsStatus, setConversationsStatus] = useState("idle"); // idle | loading | success | error
  const conversationsRequestId = useRef(0);

  const persistSession = useCallback((body, fallbackEmail) => {
    // The login endpoint only guarantees a success message back — it may
    // not echo user fields or a token at all. A 2xx response from
    // /auths/login is itself proof of a valid session, so we still record
    // the caller as signed in (using the email they authenticated with)
    // even when the body carries nothing else to key off of.
    const nextUser = extractUser(body) || (fallbackEmail ? { email: fallbackEmail } : null);
    const token = extractToken(body);
    if (nextUser) {
      setUser(nextUser);
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        // storage unavailable — session still works for this tab
      }
    }
    if (token) {
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } catch {
        // storage unavailable — token simply won't persist across reloads
      }
    }
    return nextUser;
  }, []);

  const signup = useCallback(
    async (payload, options) => {
      const body = await signUpRequest(payload, options);
      // Signup does not sign the user in — it only creates the account.
      // The user still goes through the Sign In page, matching the flow
      // described by the auth pages ("Already have an account? Sign In").
      return body;
    },
    []
  );

  const login = useCallback(
    async (payload, options) => {
      const body = await signInRequest(payload, options);
      persistSession(body, payload.email);
      return body;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    setUser(null);
    setProfile(null);
    setProfileStatus("idle");
    setImageVersion(null);
    profileRequestId.current += 1; // let any in-flight fetch's response be ignored
    setConversations([]);
    setConversationsStatus("idle");
    conversationsRequestId.current += 1; // same, for any in-flight conversation fetch
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(IMAGE_VERSION_STORAGE_KEY);
    } catch {
      // storage unavailable — clearing in-memory state is still enough
    }
  }, []);

  const loadProfile = useCallback(async () => {
    const requestId = ++profileRequestId.current;
    setProfileStatus("loading");
    try {
      const body = await fetchProfileRequest();
      if (profileRequestId.current !== requestId) return; // superseded (logout/refetch mid-flight)
      // Use exactly the fields the backend documents — no invented/fake data.
      setProfile({ username: body?.username, email: body?.email, imageUri: body?.imageUri });
      setProfileStatus("success");
    } catch (err) {
      if (profileRequestId.current !== requestId) return;
      // A temporary backend outage (network failure, restart, status 0/5xx)
      // must not wipe an already-loaded profile — only a real "you are not
      // this user anymore" response (401/403) should clear it. Everything
      // else just surfaces the error state so the UI can offer a retry
      // while keeping whatever profile is already on screen.
      const isAuthFailure = err instanceof ApiError && (err.status === 401 || err.status === 403);
      if (isAuthFailure) setProfile(null);
      setProfileStatus("error");
    }
  }, []);

  // Uploads/replaces the authenticated user's profile photo via
  // POST /api/v1/auths/upload/image (see profileApi.js — exact multipart
  // field name "document", exact response shape { id, image,
  // lastUploadedTime }), then updates shared state so the new image
  // appears everywhere without a full-page refresh. This is a deliberate
  // cache invalidation (a known mutation just happened), not the kind of
  // redundant polling `loadProfile` otherwise avoids — see the effect
  // below for the normal "only fetch when unavailable" rule.
  const uploadImage = useCallback(
    async (file, options) => {
      const body = await uploadProfileImageRequest(file, options);
      const nextVersion = body?.lastUploadedTime || Date.now();
      setImageVersion(nextVersion);
      try {
        localStorage.setItem(IMAGE_VERSION_STORAGE_KEY, String(nextVersion));
      } catch {
        // storage unavailable — cache-busting still works for this tab
        // until the next refresh
      }
      // Re-sync the full profile in the background in case the backend's
      // `imageUri` value itself changed with this upload.
      loadProfile();
      return body;
    },
    [loadProfile]
  );

  // GET /api/v1/auths/conversation — fetches the authenticated user's
  // conversation ids from the backend, which is the cross-browser source
  // of truth (see ConversationContext's header comment: localStorage is
  // only a per-browser cache and must never be treated as authoritative).
  // A 401/error here just leaves `conversations` empty; it never causes
  // the frontend to invent an id.
  const loadConversations = useCallback(async () => {
    const requestId = ++conversationsRequestId.current;
    setConversationsStatus("loading");
    try {
      const body = await fetchConversationsRequest();
      if (conversationsRequestId.current !== requestId) return; // superseded
      const list = Array.isArray(body) ? body : [];
      setConversations(list);
      setConversationsStatus("success");
      if (import.meta.env.DEV) {
        // Full records (not just ids) so the actual field name for each
        // conversation's feature (see restoreAssignment.js's header
        // comment — unconfirmed exact spelling) is visible directly in
        // the console instead of guessed at.
        console.debug("[AuthContext] GET /api/v1/auths/conversation ->", list);
      }
    } catch (err) {
      if (conversationsRequestId.current !== requestId) return;
      // Same reasoning as loadProfile above: a temporary backend outage
      // must preserve whatever conversation list was already loaded (so
      // an already-restored chat doesn't silently look unrestorable),
      // and only a real auth failure clears it.
      const isAuthFailure = err instanceof ApiError && (err.status === 401 || err.status === 403);
      if (isAuthFailure) setConversations([]);
      setConversationsStatus("error");
    }
  }, []);

  // Fetch the real profile, and the user's conversation list, any time we
  // have an authenticated session — right after login, after the Google
  // OAuth round trip, and on a full page reload where `user` is restored
  // from storage. This is what makes conversation restoration work
  // regardless of which browser the user authenticates from.
  useEffect(() => {
    if (user) {
      loadProfile();
      loadConversations();
    } else {
      setProfile(null);
      setProfileStatus("idle");
      setConversations([]);
      setConversationsStatus("idle");
    }
    // Only re-run when the session itself changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // The URL to use for the current user's profile photo <img src>, or null
  // when no image is known to exist yet (no imageUri from the backend, and
  // no upload has happened this session) — callers should fall back to the
  // existing initials avatar in that case rather than requesting an image
  // that isn't there. `profile?.imageUri` is used purely as an existence
  // signal here (see resolveProfileImageSrc's header comment) — the actual
  // <img> URL always points at the dedicated GET /auths/profile/image
  // resource endpoint, never at the raw imageUri value itself.
  const profileImageSrc = useMemo(() => {
    if (!user) return null;
    if (!profile?.imageUri && !imageVersion) return null;
    return resolveProfileImageSrc(imageVersion);
  }, [user, profile?.imageUri, imageVersion]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      signup,
      login,
      logout,
      establishSession: persistSession,
      profile,
      profileLoading: profileStatus === "loading",
      profileError: profileStatus === "error",
      refreshProfile: loadProfile,
      profileImageSrc,
      uploadProfileImage: uploadImage,
      // Raw [{ id, userPrompt }] from GET /api/v1/auths/conversation.
      // No feature attribution yet — see the comment on the `conversations`
      // state above. Exposed here so it's inspectable (e.g. via React
      // devtools or a console log) while that mapping gets figured out.
      conversations,
      // Raw status ("idle" | "loading" | "success" | "error"), in addition
      // to the two derived booleans below. FeaturePage's auto-restore
      // effect needs to tell "hasn't started loading yet" (idle) apart
      // from "finished loading" (success/error) — collapsing both into
      // conversationsLoading:false made the two indistinguishable, which
      // let an auto-restore attempt run (and permanently mark itself
      // done) before this fetch had even been kicked off. See
      // FeaturePage's effect for the consumer side of this fix.
      conversationsStatus,
      conversationsLoading: conversationsStatus === "loading",
      conversationsError: conversationsStatus === "error",
      refreshConversations: loadConversations,
    }),
    [
      user,
      signup,
      login,
      logout,
      persistSession,
      profile,
      profileStatus,
      loadProfile,
      profileImageSrc,
      uploadImage,
      conversations,
      conversationsStatus,
      loadConversations,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
