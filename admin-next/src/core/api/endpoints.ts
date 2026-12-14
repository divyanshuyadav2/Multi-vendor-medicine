/**
 * Endpoints needed by core (auth/session). Feature endpoints live in features/<module>/api,
 * because core must not know about features. Paths are relative to the API base URL.
 */
export const AUTH_ENDPOINTS = {
  login: "login",
  logout: "logout",
  forgotPassword: "forget_password",
  resetPassword: "reset_password",
  sendEmail: "send_email",
  verifyOtp: "verify_otp",
  changePassword: "change_password",
} as const;
