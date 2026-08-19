import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, XCircle } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { OAUTH_PROVIDER_STORAGE_KEY } from "../components/auth/SocialAuthButton";

// Spring Security's OAuth2 backend does the entire code exchange itself and
// never hands the frontend a Google authorization code to exchange itself.
//
// NOT ON THE CURRENT CRITICAL PATH: the deployed OAuth2SuccessHandler sends
// existing users to the bare frontend origin (http://localhost:5173, no
// query params — see AuthContext's pending-Google-session check for how
// that's handled) and new users to /signup?oauth=google&email=... (see
// SignUp.jsx). Neither ever reaches /oauth2/redirect today. This page is
// kept as a defensive landing spot only for a *different* backend redirect
// contract than the one currently deployed — e.g. if a future version of
// OAuth2SuccessHandler starts appending token/registrationRequired query
// params directly. Update the param names below if that contract changes;
// no new backend endpoint is ever called from this page either way.
export default function OAuthCallback() {
  const { establishSession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const params = new URLSearchParams(window.location.search);
    const failure = params.get("error");
    const registrationRequired =
      params.get("registrationRequired") === "true" || params.get("needsRegistration") === "true";
    const token = params.get("token") || params.get("accessToken");
    const email = params.get("email");
    const userName = params.get("userName") || params.get("username") || params.get("name");
    const phoneNumber = params.get("phoneNumber") || params.get("phone");

    sessionStorage.removeItem(OAUTH_PROVIDER_STORAGE_KEY);

    // Google authenticated the person, but no application account exists
    // for that email yet. We never silently create one here — hand off to
    // the existing registration flow with whatever Google profile info the
    // backend preserved, so the person only has to fill in what's missing.
    if (registrationRequired && !failure) {
      navigate("/signup", {
        replace: true,
        state: { fromGoogle: true, email: email || "", userName: userName || "", phoneNumber: phoneNumber || "" },
      });
      return;
    }

    if (failure || !token) {
      setError("Unable to sign in with Google. Please try again.");
      const timer = setTimeout(() => navigate("/login", { replace: true }), 2200);
      return () => clearTimeout(timer);
    }

    establishSession({ token, email, userName }, email);
    navigate("/", { replace: true });
  }, [establishSession, navigate]);

  return (
    <AuthLayout title={error ? "Sign-in failed" : "Signing you in"} subtitle="">
      <div className="flex flex-col items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-panel) px-6 py-10 text-center animate-fade-in-up">
        {error ? (
          <>
            <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: "var(--tone-danger-bg)" }}>
              <XCircle size={30} style={{ color: "var(--tone-danger-text)" }} />
            </div>
            <p className="text-sm text-(--color-text)">{error}</p>
          </>
        ) : (
          <>
            <Loader2 size={30} className="animate-spin text-(--color-accent-1-strong)" />
            <p className="text-sm text-(--color-text-muted)">Finishing sign-in…</p>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
