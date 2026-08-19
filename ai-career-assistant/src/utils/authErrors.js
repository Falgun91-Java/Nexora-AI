// Maps backend responses from /auths/signup and /auths/login into the exact
// professional, user-facing messages required for the auth pages — never a
// raw stack trace or internal exception message.

function bodyMessage(raw) {
  if (raw && typeof raw === "object") return raw.message || raw.error || "";
  if (typeof raw === "string") return raw;
  return "";
}

export function describeLoginError(err) {
  const status = err?.status;
  if (status === 401 || status === 400) {
    return "Invalid email or password. Please check your credentials and try again.";
  }
  if (status === 0) {
    return "Could not reach the server. Please check your connection and try again.";
  }
  return "Something went wrong. Please try again later.";
}

export function describeSignupError(err) {
  const status = err?.status;
  const raw = bodyMessage(err?.raw);

  if (status === 409) {
    return {
      duplicate: true,
      message: "An account with these details already exists. Please sign in or use different account details.",
    };
  }
  if (status === 400) {
    // Some backends report the duplicate-account case as a 400 with a
    // descriptive message rather than a dedicated 409 — detect that here
    // without inventing a separate detection mechanism of our own.
    if (/already exists|already registered|already in use|duplicate/i.test(raw)) {
      return {
        duplicate: true,
        message: "An account with these details already exists. Please sign in or use different account details.",
      };
    }
    return { duplicate: false, message: raw || "Please check the details you entered and try again." };
  }
  if (status === 0) {
    return { duplicate: false, message: "Could not reach the server. Please check your connection and try again." };
  }
  return { duplicate: false, message: "Something went wrong. Please try again later." };
}
