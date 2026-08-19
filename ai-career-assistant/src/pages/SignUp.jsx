import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { User, Mail, CheckCircle2, ArrowRight } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";
import PasswordInput from "../components/auth/PasswordInput";
import PhoneInput, { toBackendPhone } from "../components/auth/PhoneInput";
import FormField from "../components/auth/FormField";
import Button from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { GoogleGlyph, OAUTH_PROVIDER_STORAGE_KEY } from "../components/auth/SocialAuthButton";
import { useAuth } from "../context/AuthContext";
import {
  validateUsername,
  validateEmail,
  validatePassword,
  validatePhoneLocalDigits,
} from "../utils/authValidation";
import { describeSignupError } from "../utils/authErrors";

const FIELD_VALIDATORS = {
  userName: validateUsername,
  email: validateEmail,
  password: validatePassword,
  phoneNumber: validatePhoneLocalDigits,
};

const INITIAL_FORM = { userName: "", email: "", password: "", phoneNumber: "" };

export default function SignUp() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { push: pushToast } = useToast();

  // The backend's OAuth2SuccessHandler redirects unregistered Google users
  // straight here as a full browser navigation:
  //   /signup?oauth=google&email=<encoded-email>
  // (it never silently creates an account). We capture this ONCE via a
  // lazy initializer rather than reading `location.search` on every
  // render: the mount effect below calls `window.history.replaceState`
  // to tidy the visible URL, and some router versions re-sync
  // `useLocation()` after that — recomputing `fromGoogle` from the (now
  // stripped) query string on a later render would flip the banner off
  // right after it appeared, sometimes fast enough to never actually
  // paint. Capturing it once means the banner and email prefill can
  // never be affected by that cleanup.
  const [oauthGoogleContext] = useState(() => {
    // Wrapped defensively: this runs during the very first render, before
    // anything else on the page — if a malformed/unexpected redirect ever
    // threw here, an uncaught error at this point would blank the entire
    // Sign Up page instead of just skipping the OAuth banner. Falling back
    // to "not from Google" is always a safe default; the manual signup
    // form still works either way.
    try {
      const params = new URLSearchParams(location.search);
      const isFromGoogle = params.get("oauth") === "google";
      // URLSearchParams already URL-decodes values, so `message` arrives as
      // plain text here — never render it as HTML, only as React text content,
      // so a compromised/odd backend value can't do anything but display oddly.
      const backendMessage = isFromGoogle ? (params.get("message") || "").trim() : "";
      const result = {
        fromGoogle: isFromGoogle,
        email: isFromGoogle ? params.get("email") || "" : "",
        // Prefer the backend's own explanation; only fall back to a generic
        // line if the redirect didn't carry one, so we never invent a fake
        // reason the backend didn't actually give us.
        message: backendMessage || "Your Google account has been authenticated, but you don't have a Nexora AI account yet.",
      };
      // Scrub oauth/email/message out of the visible URL as part of this
      // same synchronous render pass — before the browser ever finishes
      // loading the page — instead of waiting for a post-mount effect.
      // That's what actually keeps the raw backend message out of the
      // address bar, rather than just clearing it a moment later.
      if (isFromGoogle && typeof window !== "undefined") {
        window.history.replaceState({}, "", location.pathname);
      }
      return result;
    } catch {
      return { fromGoogle: false, email: "", message: "" };
    }
  });
  const { fromGoogle, email: oauthEmail, message: oauthMessage } = oauthGoogleContext;

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    email: oauthEmail,
  }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null); // { message, duplicate }
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (fromGoogle) {
      // URL was already scrubbed synchronously in the lazy initializer
      // above, before this component ever painted — nothing left to do
      // to the address bar here.
      // Reaching /signup?oauth=google means this Google email is NOT yet
      // registered — the account isn't real until this form is submitted.
      // Clear the "Google redirect in flight" marker now so that if the
      // person navigates away before finishing registration, AuthContext's
      // pending-session check (see readInitialUser) can't mistake the
      // leftover marker for a completed, existing-user sign-in later.
      try {
        sessionStorage.removeItem(OAUTH_PROVIDER_STORAGE_KEY);
      } catch {
        // sessionStorage unavailable — nothing to clean up
      }
      // Professional, animated heads-up (same toast system used across the
      // rest of the app) explaining *why* they landed on the signup form
      // instead of straight inside the app — this is the moment the
      // backend has already decided existsByEmail() was false.
      pushToast(oauthMessage, "info", 6000);
    }
    // Only ever needs to run once, on the initial load carrying the params.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: FIELD_VALIDATORS[name](value) }));
    }
    if (formError) setFormError(null);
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
    setTouched({ userName: true, email: true, password: true, phoneNumber: true });
    return Object.values(nextErrors).every((e) => !e);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    if (!validateAll()) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await signup({ ...form, phoneNumber: toBackendPhone(form.phoneNumber) });
      setSuccess(true);
      setTimeout(() => navigate("/login", { state: { justRegistered: true, email: form.email } }), 1800);
    } catch (err) {
      setFormError(describeSignupError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <AuthLayout title="Account created" subtitle="You're all set.">
        <div className="flex flex-col items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-panel) px-6 py-10 text-center animate-fade-in-up">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full animate-pop"
            style={{ backgroundColor: "var(--tone-success-bg)" }}
          >
            <CheckCircle2 size={30} style={{ color: "var(--tone-success-text)" }} />
          </div>
          <p className="text-sm text-(--color-text)">
            Your account has been created successfully. Redirecting you to sign in…
          </p>
          <Link
            to="/login"
            state={{ justRegistered: true, email: form.email }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-(--color-accent-1-strong) hover:underline"
          >
            Sign in now <ArrowRight size={14} />
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle={fromGoogle ? "Almost there — finish setting up your account." : "Start building your career with Nexora AI."}
    >
      {fromGoogle ? (
        <div
          className="google-required-card relative mb-6 overflow-hidden rounded-xl border px-4 py-4 text-sm text-(--color-text)"
          style={{ borderColor: "var(--tone-accent-border)", backgroundColor: "var(--tone-accent-bg)" }}
        >
          {/* Animated Google-brand accent bar down the left edge — a quiet
              nod to the button's shimmer elsewhere, not a repeat of it. */}
          <span className="google-required-accent" aria-hidden="true" />

          <div className="flex items-start gap-3">
            <span className="google-required-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--color-panel-raised) border border-(--color-border)">
              <GoogleGlyph />
            </span>
            <div className="min-w-0 space-y-1 animate-fade-in-up" style={{ animationDelay: "80ms" }}>
              <p className="font-semibold text-(--color-text)">Account setup required</p>
              {/* Rendered as plain text (never dangerouslySetInnerHTML), so this
                  can only ever show as text on the page — matching the backend's
                  own wording rather than a hardcoded stand-in for it. */}
              <p className="break-anywhere text-(--color-text-muted) leading-relaxed">{oauthMessage}</p>
            </div>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField id="signup-username" label="Username" error={touched.userName ? errors.userName : ""}>
          {(fieldProps) => (
            <AuthInput
              {...fieldProps}
              icon={User}
              type="text"
              autoComplete="username"
              placeholder="falgun_kadiya"
              value={form.userName}
              onChange={(e) => updateField("userName", e.target.value)}
              onBlur={() => handleBlur("userName")}
              error={touched.userName ? errors.userName : ""}
              disabled={submitting}
            />
          )}
        </FormField>

        <FormField
          id="signup-email"
          label="Email"
          error={touched.email ? errors.email : ""}
          hint={fromGoogle && !touched.email ? "Verified via Google" : ""}
        >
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
              disabled={submitting}
              readOnly={fromGoogle}
            />
          )}
        </FormField>

        <FormField
          id="signup-password"
          label="Password"
          error={touched.password ? errors.password : ""}
          hint={!touched.password ? "4-15 characters, with at least one letter and one number." : ""}
        >
          {(fieldProps) => (
            <PasswordInput
              {...fieldProps}
              autoComplete="new-password"
              placeholder="Create a password"
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              onBlur={() => handleBlur("password")}
              error={touched.password ? errors.password : ""}
              disabled={submitting}
            />
          )}
        </FormField>

        <FormField
          id="signup-phone"
          label="Phone Number"
          error={touched.phoneNumber ? errors.phoneNumber : ""}
          hint={!touched.phoneNumber ? "10-digit Indian mobile number." : ""}
        >
          {(fieldProps) => (
            <PhoneInput
              {...fieldProps}
              value={form.phoneNumber}
              onChange={(digits) => updateField("phoneNumber", digits)}
              onBlur={() => handleBlur("phoneNumber")}
              error={touched.phoneNumber ? errors.phoneNumber : ""}
              disabled={submitting}
            />
          )}
        </FormField>

        {formError ? (
          <div
            role="alert"
            className="animate-fade-in-up rounded-lg border px-3.5 py-3 text-sm space-y-2"
            style={{ borderColor: "var(--tone-danger-border)", backgroundColor: "var(--tone-danger-bg)" }}
          >
            <p className="break-anywhere text-(--color-text)">{formError.message}</p>
            {formError.duplicate ? (
              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-sm font-medium text-(--color-accent-1-strong) hover:underline"
              >
                Sign In <ArrowRight size={13} />
              </Link>
            ) : null}
          </div>
        ) : null}

        <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full mt-2">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-(--color-text-muted)">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-(--color-accent-1-strong) hover:underline">
          Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
