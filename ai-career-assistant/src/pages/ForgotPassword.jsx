import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, KeyRound } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";
import PasswordInput from "../components/auth/PasswordInput";
import OtpInput from "../components/auth/OtpInput";
import OtpTimer from "../components/auth/OtpTimer";
import FormField from "../components/auth/FormField";
import Button from "../components/ui/Button";
import { useNotifications } from "../components/notifications/NotificationProvider";
import { sendOtp, verifyOtp, resetPassword } from "../api/otpApi";
import { describeOtpError, extractOtpMessage } from "../utils/otpErrors";
import { validateEmail, validateOtpCode, validateNewPassword, validateConfirmPassword } from "../utils/authValidation";

// Detects the backend's specific "no account" message so the UI can offer
// a helpful Sign Up link — purely a UI branch, never a rewrite of the
// backend's own wording, which is still shown verbatim above it.
function isAccountNotFound(err) {
  const msg = extractOtpMessage(err);
  return err?.status === 404 || /doesn't exist|does not exist|create an account/i.test(msg);
}

const STEPS = { EMAIL: "email", OTP: "otp", RESET: "reset", DONE: "done" };
// Purely a display value for the countdown ring — the backend's own Redis
// TTL is what actually governs expiry; this just mirrors it for the UI.
const OTP_TTL_SECONDS = 5 * 60;

export default function ForgotPassword() {
  const navigate = useNavigate();
  const notify = useNotifications();

  const [step, setStep] = useState(STEPS.EMAIL);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [accountMissing, setAccountMissing] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordTouched, setPasswordTouched] = useState({});

  const [sendingOtp, setSendingOtp] = useState(false);
  const [resending, setResending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function submitSendOtp(e) {
    e?.preventDefault();
    const err = validateEmail(email);
    setEmailError(err);
    setEmailTouched(true);
    if (err) return;

    setSendingOtp(true);
    setAccountMissing(false);
    try {
      const body = await sendOtp({ email: email.trim() });
      const backendMessage = extractOtpMessage({ raw: body }) || (typeof body === "string" ? body : "");
      notify.success("Code sent", backendMessage || "Check your inbox for the verification code.");
      setOtpExpiresAt(Date.now() + OTP_TTL_SECONDS * 1000);
      setStep(STEPS.OTP);
    } catch (err) {
      if (isAccountNotFound(err)) setAccountMissing(true);
      notify.error("Couldn't send the code", describeOtpError(err));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleResend() {
    if (resending || sendingOtp) return;
    setResending(true);
    try {
      const body = await sendOtp({ email: email.trim() });
      const backendMessage = extractOtpMessage({ raw: body }) || (typeof body === "string" ? body : "");
      notify.success("Code sent again", backendMessage || "Check your inbox for the new code.");
      setOtpExpiresAt(Date.now() + OTP_TTL_SECONDS * 1000);
      setOtp("");
      setOtpError("");
    } catch (err) {
      // The backend's real 1-request-per-minute rule surfaces here verbatim
      // (e.g. the rate-limit message) — no client-side countdown pretends
      // to enforce it ahead of time.
      const type = err?.status === 429 ? "warning" : "error";
      notify[type]("Couldn't resend the code", describeOtpError(err));
    } finally {
      setResending(false);
    }
  }

  async function submitVerifyOtp(e) {
    e?.preventDefault();
    const code = otp.trim();
    const err = validateOtpCode(code);
    setOtpError(err);
    if (err) return;

    setVerifying(true);
    try {
      const body = await verifyOtp({ email: email.trim(), enteredOTP: code });
      const backendMessage = extractOtpMessage({ raw: body }) || (typeof body === "string" ? body : "");

      // The backend endpoint always responds 200 for this call and encodes
      // the actual result in the message text itself ("OTP has been
      // verified" / "Invalid OTP" / "OTP has expired") rather than via HTTP
      // status. So success vs. failure has to be read from that exact text
      // — not inferred from the request not throwing.
      if (backendMessage.trim() === "OTP has been verified") {
        notify.success("Verified", backendMessage);
        setStep(STEPS.RESET);
      } else {
        setOtp("");
        notify.error("Verification failed", backendMessage || "That code isn't valid. Please try again.");
      }
    } catch (err) {
      setOtpError("");
      notify.error("Verification failed", describeOtpError(err));
    } finally {
      setVerifying(false);
    }
  }

  function validateResetFields() {
    const next = {
      newPassword: validateNewPassword(newPassword),
      confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
    };
    setPasswordErrors(next);
    setPasswordTouched({ newPassword: true, confirmPassword: true });
    return Object.values(next).every((e) => !e);
  }

  async function submitResetPassword(e) {
    e.preventDefault();
    if (!validateResetFields()) return;

    setResetting(true);
    try {
      const body = await resetPassword({
        email: email.trim(),
        newPassword,
        confirmPassword,
      });
      const backendMessage = extractOtpMessage({ raw: body }) || (typeof body === "string" ? body : "");
      notify.success("Password reset", backendMessage || "Your password has been reset successfully.");
      setStep(STEPS.DONE);
      setTimeout(() => navigate("/login", { state: { email } }), 1800);
    } catch (err) {
      notify.error("Couldn't reset password", describeOtpError(err));
    } finally {
      setResetting(false);
    }
  }

  if (step === STEPS.DONE) {
    return (
      <AuthLayout title="Password reset" subtitle="You're all set.">
        <div className="flex flex-col items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-panel) px-6 py-10 text-center animate-fade-in-up">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full animate-pop"
            style={{ backgroundColor: "var(--tone-success-bg)" }}
          >
            <CheckCircle2 size={30} style={{ color: "var(--tone-success-text)" }} />
          </div>
          <p className="text-sm text-(--color-text)">
            Your password has been reset successfully. Redirecting you to sign in…
          </p>
          <Link
            to="/login"
            state={{ email }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-(--color-accent-1-strong) hover:underline"
          >
            Sign in now <ArrowRight size={14} />
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (step === STEPS.RESET) {
    return (
      <AuthLayout title="Set a new password" subtitle={`Choose a new password for ${email}.`}>
        <form onSubmit={submitResetPassword} noValidate className="space-y-4">
          <FormField
            id="reset-new-password"
            label="New password"
            error={passwordTouched.newPassword ? passwordErrors.newPassword : ""}
          >
            {(fieldProps) => (
              <PasswordInput
                {...fieldProps}
                autoComplete="new-password"
                placeholder="Enter a new password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (passwordTouched.newPassword) {
                    setPasswordErrors((prev) => ({ ...prev, newPassword: validateNewPassword(e.target.value) }));
                  }
                }}
                onBlur={() => {
                  setPasswordTouched((prev) => ({ ...prev, newPassword: true }));
                  setPasswordErrors((prev) => ({ ...prev, newPassword: validateNewPassword(newPassword) }));
                }}
                error={passwordTouched.newPassword ? passwordErrors.newPassword : ""}
                disabled={resetting}
              />
            )}
          </FormField>

          <FormField
            id="reset-confirm-password"
            label="Confirm new password"
            error={passwordTouched.confirmPassword ? passwordErrors.confirmPassword : ""}
          >
            {(fieldProps) => (
              <PasswordInput
                {...fieldProps}
                autoComplete="new-password"
                placeholder="Re-enter the new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (passwordTouched.confirmPassword) {
                    setPasswordErrors((prev) => ({
                      ...prev,
                      confirmPassword: validateConfirmPassword(newPassword, e.target.value),
                    }));
                  }
                }}
                onBlur={() => {
                  setPasswordTouched((prev) => ({ ...prev, confirmPassword: true }));
                  setPasswordErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
                  }));
                }}
                error={passwordTouched.confirmPassword ? passwordErrors.confirmPassword : ""}
                disabled={resetting}
              />
            )}
          </FormField>

          <Button type="submit" variant="primary" size="lg" loading={resetting} className="w-full mt-2">
            Reset password
          </Button>
        </form>
      </AuthLayout>
    );
  }

  if (step === STEPS.OTP) {
    return (
      <AuthLayout title="Enter verification code" subtitle={`We sent a 5-digit code to ${email}.`}>
        <form onSubmit={submitVerifyOtp} noValidate className="space-y-5">
          {otpExpiresAt ? (
            <div className="flex justify-center">
              <OtpTimer expiresAt={otpExpiresAt} totalSeconds={OTP_TTL_SECONDS} />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <OtpInput
              id="otp-code"
              value={otp}
              onChange={(v) => {
                setOtp(v);
                if (otpError) setOtpError("");
              }}
              onComplete={() => {}}
              error={otpError}
              disabled={verifying}
            />
            {otpError ? (
              <p className="flex items-center justify-center gap-1.5 text-xs text-(--tone-danger-text) animate-fade-in-up">
                {otpError}
              </p>
            ) : null}
          </div>

          <Button type="submit" variant="primary" size="lg" loading={verifying} className="w-full">
            Verify code
          </Button>

          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep(STEPS.EMAIL);
                setOtp("");
                setOtpError("");
                setOtpExpiresAt(null);
              }}
              className="inline-flex items-center gap-1.5 font-medium text-(--color-text-muted) hover:text-(--color-text) transition-colors"
            >
              <ArrowLeft size={14} /> Change email
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || verifying}
              className="inline-flex items-center gap-1.5 font-medium text-(--color-accent-1-strong) hover:underline disabled:opacity-50 disabled:no-underline"
            >
              <RotateCcw size={14} className={resending ? "animate-spin" : ""} /> Resend code
            </button>
          </div>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password" subtitle="Enter your account email and we'll send you a verification code.">
      <form onSubmit={submitSendOtp} noValidate className="space-y-4">
        <FormField id="forgot-email" label="Email" error={emailTouched ? emailError : ""}>
          {(fieldProps) => (
            <AuthInput
              {...fieldProps}
              icon={Mail}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailTouched) setEmailError(validateEmail(e.target.value));
                if (accountMissing) setAccountMissing(false);
              }}
              onBlur={() => {
                setEmailTouched(true);
                setEmailError(validateEmail(email));
              }}
              error={emailTouched ? emailError : ""}
              disabled={sendingOtp}
            />
          )}
        </FormField>

        {accountMissing ? (
          <p className="text-sm text-(--color-text-muted)">
            Don&apos;t have an account?{" "}
            <Link to="/signup" className="font-medium text-(--color-accent-1-strong) hover:underline">
              Create one <ArrowRight size={12} className="inline" />
            </Link>
          </p>
        ) : null}

        <Button type="submit" variant="primary" size="lg" icon={KeyRound} loading={sendingOtp} className="w-full mt-2">
          Send verification code
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-(--color-text-muted)">
        Remembered your password?{" "}
        <Link to="/login" className="font-medium text-(--color-accent-1-strong) hover:underline">
          Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
