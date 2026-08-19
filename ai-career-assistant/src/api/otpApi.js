import { apiPostJson } from "./httpClient";

// Base path is /api/v1 (added by httpClient) + /otps, matching the actual
// backend exactly:
//   POST /api/v1/otps/send
//   POST /api/v1/otps/verification
//   POST /api/v1/otps/reset-password
// Request/response shapes are the backend's own contract — nothing here
// renames, reshapes, or adds fields beyond what the backend documents.

export function sendOtp({ email }, options) {
  return apiPostJson("/otps/send", { email }, options);
}

export function verifyOtp({ email, enteredOTP }, options) {
  return apiPostJson("/otps/verification", { email, enteredOTP }, options);
}

export function resetPassword({ email, newPassword, confirmPassword }, options) {
  return apiPostJson("/otps/reset-password", { email, newPassword, confirmPassword }, options);
}
