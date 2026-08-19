// Frontend validation mirrors the backend's actual rules exactly — these
// patterns must never drift from what /api/v1/auths/signup and
// /api/v1/auths/login enforce server-side.

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Backend rule: 4–15 chars, at least one letter and one number.
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{4,15}$/;
// Indian mobile number: +91 followed by exactly 10 digits, first digit 6-9.
export const PHONE_PATTERN = /^\+91[6-9]\d{9}$/;

export function validateUsername(value) {
  const v = (value || "").trim();
  if (!v) return "Username is required.";
  if (!USERNAME_PATTERN.test(v)) {
    return "Username must be 3-30 characters and can only contain letters, numbers, and underscores.";
  }
  return "";
}

export function validateEmail(value) {
  const v = (value || "").trim();
  if (!v) return "Email is required.";
  if (!EMAIL_PATTERN.test(v)) return "Enter a valid email address.";
  return "";
}

export function validatePassword(value) {
  const v = value || "";
  if (!v) return "Password is required.";
  if (v.length < 4 || v.length > 15) return "Password must be 4-15 characters long.";
  if (!PASSWORD_PATTERN.test(v)) return "Password must include at least one letter and one number.";
  return "";
}

export function validatePhoneNumber(value) {
  const v = (value || "").trim();
  if (!v) return "Phone number is required.";
  if (!PHONE_PATTERN.test(v)) {
    return "Enter a valid Indian mobile number in the format +91 followed by 10 digits (starting with 6-9).";
  }
  return "";
}

// Used by the redesigned phone input, which only ever collects the 10 local
// digits (the +91 prefix is fixed and non-editable) — this validates the
// exact same backend rule, just phrased for what the user actually typed.
export function validatePhoneLocalDigits(digits) {
  const v = (digits || "").trim();
  if (!v) return "Mobile number is required.";
  if (v.length < 10) return "Enter all 10 digits of your mobile number.";
  if (!/^[6-9]\d{9}$/.test(v)) return "Enter a valid Indian mobile number starting with 6-9.";
  return "";
}

// OTP/password-recovery field checks below are intentionally shallow —
// they only catch "you clearly can't submit this yet" cases (empty, wrong
// length) so the UI can disable a button or show a quick hint. The actual
// business rules (OTP correctness/expiry, password policy, match-or-not)
// are owned entirely by the backend and surfaced via its own response
// message — never re-implemented or second-guessed here.

export function validateOtpCode(value) {
  const v = (value || "").trim();
  if (!v) return "Enter the code we sent you.";
  if (!/^\d{5}$/.test(v)) return "Enter the 5-digit code.";
  return "";
}

export function validateNewPassword(value) {
  const v = value || "";
  if (!v) return "New password is required.";
  return "";
}

export function validateConfirmPassword(password, confirmValue) {
  const v = confirmValue || "";
  if (!v) return "Please confirm your new password.";
  if (v !== password) return "Passwords doesn't match";
  return "";
}
