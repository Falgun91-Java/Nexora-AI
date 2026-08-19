import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, CheckCircle2, XCircle } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";
import PasswordInput from "../components/auth/PasswordInput";
import FormField from "../components/auth/FormField";
import SocialAuthButton, { OAUTH_PROVIDER_STORAGE_KEY } from "../components/auth/SocialAuthButton";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { validateEmail, validatePassword } from "../utils/authValidation";
import { describeLoginError } from "../utils/authErrors";
import { startOAuthLogin } from "../api/oauthApi";
import { useNotifications } from "../components/notifications/NotificationProvider";

// Real navigation gives no direct JS "it failed" event for a cross-origin
// redirect — a successful one simply unloads this document (firing
// `pagehide`) before any timer would matter. This bound only exists so a
// redirect that never actually left the page (blocked, dropped connection,
// etc.) can't leave the button stuck showing "Redirecting…" forever; it
// never marks anything as succeeded, it only stops waiting.
const OAUTH_REDIRECT_WATCHDOG_MS = 12000;

const FIELD_VALIDATORS = { email: validateEmail, password: validatePassword };
const INITIAL_FORM = { email: "", password: "" };

const DEFAULT_SUCCESS_MESSAGE = "Welcome back! You've signed in successfully.";

export default function SignIn() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useNotifications();

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    email: location.state?.email || "",
  }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [justRegistered, setJustRegistered] = useState(!!location.state?.justRegistered);
  // Whether the Google sign-in redirect is in flight — also doubles as
  // the "prevent duplicate clicks" guard alongside the email/password form.
  const [googleLoading, setGoogleLoading] = useState(false);

  const busy = submitting || googleLoading;

  // Clear the "account created" banner once the user starts interacting,
  // and clear the router state so a refresh doesn't bring it back.
  useEffect(() => {
    if (location.state?.justRegistered) {
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  // Some backend OAuth2 failure handlers redirect straight back to the
  // frontend's own /login route with ?error=... rather than through a
  // dedicated callback page — surface that professionally if present, then
  // clean the URL so a refresh doesn't keep re-showing it.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.has("error")) {
      sessionStorage.removeItem(OAUTH_PROVIDER_STORAGE_KEY);
      setFormError("Unable to sign in with Google. Please try again.");
      window.history.replaceState({}, "", location.pathname);
    }
  }, [location.search, location.pathname]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: FIELD_VALIDATORS[name](value) }));
    }
    if (formError) setFormError("");
    if (justRegistered) setJustRegistered(false);
  }

  function handleBlur(name) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: FIELD_VALIDATORS[name](form[name]) }));
  }

  function validateAll() {
    const nextErrors = Object.fromEntries(
      Object.entries(FIELD_VALIDATORS).map(([name, validate]) => [name, validate(form[name])])
    );
    setErrors(nextErrors);
    setTouched({ email: true, password: true });
    return Object.values(nextErrors).every((e) => !e);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    if (!validateAll()) return;

    setSubmitting(true);
    setFormError("");
    try {
      const body = await login(form);
      // Prefer the backend's own success message when it provides one;
      // only fall back to a hardcoded string when it doesn't.
      const backendMessage = body && typeof body === "object" ? body.message : null;
      setSubmitting(false);
      setSuccessMessage(backendMessage || DEFAULT_SUCCESS_MESSAGE);
      setTimeout(() => navigate("/", { replace: true }), 900);
    } catch (err) {
      setSubmitting(false);
      setFormError(describeLoginError(err));
    }
  }

  function handleGoogleClick() {
    if (busy) return;
    setFormError("");
    setGoogleLoading(true);
    // Remembered so the callback page (or this page, if the backend
    // redirects failures straight back here) can recognize an in-flight
    // Google attempt — the OAuth2 redirect chain leaves this page
    // entirely, so component state alone wouldn't survive the round trip.
    sessionStorage.setItem(OAUTH_PROVIDER_STORAGE_KEY, "google");

    // A successful redirect unloads this document — `pagehide` is the
    // real, browser-native signal that navigation is actually committing,
    // so once it fires there's nothing left to reset (the page is gone).
    let settled = false;
    const handlePageHide = () => {
      settled = true;
    };
    window.addEventListener("pagehide", handlePageHide);

    const restoreButton = (message) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("pagehide", handlePageHide);
      clearTimeout(watchdog);
      sessionStorage.removeItem(OAUTH_PROVIDER_STORAGE_KEY);
      setGoogleLoading(false);
      notify.error("Unable to start Google sign-in", message);
    };

    // Only fires if this document is still around — i.e. the redirect
    // never actually left the page. It doesn't guess success or failure;
    // it just stops an indefinite spinner once a real redirect clearly
    // isn't happening.
    const watchdog = setTimeout(() => {
      restoreButton("Please check your connection and try again.");
    }, OAUTH_REDIRECT_WATCHDOG_MS);

    const started = startOAuthLogin("google");
    if (!started) {
      clearTimeout(watchdog);
      restoreButton("Please check your connection and try again.");
    }
  }

  return (
    <AuthLayout title="Sign in" subtitle="Welcome back — enter your details to continue.">
      {justRegistered ? (
        <div
          className="mb-4 animate-fade-in-up rounded-lg border px-3.5 py-3 text-sm text-(--color-text)"
          style={{ borderColor: "var(--tone-success-border)", backgroundColor: "var(--tone-success-bg)" }}
        >
          Your account was created — sign in to get started.
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border px-3.5 py-3 text-sm text-(--color-text) animate-fade-in-up"
          style={{ borderColor: "var(--tone-success-border)", backgroundColor: "var(--tone-success-bg)" }}
        >
          <CheckCircle2 size={18} className="shrink-0 animate-pop" style={{ color: "var(--tone-success-text)" }} />
          <span className="break-anywhere">{successMessage}</span>
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            <SocialAuthButton loading={googleLoading} disabled={submitting} onClick={handleGoogleClick} />
          </div>

          <div className="my-5 flex items-center gap-3" role="separator" aria-orientation="horizontal">
            <div className="h-px flex-1 bg-(--color-border)" />
            <span className="text-xs font-medium text-(--color-text-faint)">or continue with email</span>
            <div className="h-px flex-1 bg-(--color-border)" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField id="login-email" label="Email" error={touched.email ? errors.email : ""}>
              {(fieldProps) => (
                <AuthInput
                  {...fieldProps}
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  onBlur={() => handleBlur("email")}
                  error={touched.email ? errors.email : ""}
                  disabled={busy}
                />
              )}
            </FormField>

            <FormField id="login-password" label="Password" error={touched.password ? errors.password : ""}>
              {(fieldProps) => (
                <PasswordInput
                  {...fieldProps}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  onBlur={() => handleBlur("password")}
                  error={touched.password ? errors.password : ""}
                  disabled={busy}
                />
              )}
            </FormField>

            <div className="-mt-2 flex justify-end">
              <Link to="/forgot-password" className="text-sm font-medium text-(--color-accent-1-strong) hover:underline">
                Forgot password?
              </Link>
            </div>

            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 animate-fade-in-up rounded-lg border px-3.5 py-3 text-sm"
                style={{ borderColor: "var(--tone-danger-border)", backgroundColor: "var(--tone-danger-bg)" }}
              >
                <XCircle size={16} className="mt-0.5 shrink-0" style={{ color: "var(--tone-danger-text)" }} />
                <span className="break-anywhere text-(--color-text)">{formError}</span>
              </div>
            ) : null}

            <Button type="submit" variant="primary" size="lg" loading={submitting} disabled={busy} className="w-full mt-2">
              Sign In
            </Button>
          </form>
        </>
      )}

      <p className="mt-6 text-center text-sm text-(--color-text-muted)">
        Don&apos;t have an account?{" "}
        <Link to="/signup" className="font-medium text-(--color-accent-1-strong) hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
