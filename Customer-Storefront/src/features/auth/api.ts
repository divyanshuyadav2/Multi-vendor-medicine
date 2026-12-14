import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';

export interface LoginRequest {
  email: string;
  password: string;
  /** Guest cart id; the API merges that cart into the user's. */
  unique_id: string;
}

export interface LoginResponse extends ApiResponse {
  access_token: string;
  first_name: string;
  last_name: string;
  user_id: number;
}

export interface SignUpRequest {
  first_name: string;
  last_name: string;
  gender: string;
  /** yyyy-mm-dd */
  dob: string;
  email: string;
  mobile: string;
  calling_code: string;
  password: string;
  password_confirmation: string;
}

export interface VerifyOtpResponse extends ApiResponse {
  user_id: number;
  country_id?: string;
}

export interface ResetPasswordRequest {
  user_id: number | string;
  password: string;
  confirm_password: string;
}

export const authApi = {
  login: (body: LoginRequest) => api.post<LoginResponse>(ENDPOINTS.auth.login, body),

  signUp: (body: SignUpRequest) => api.post(ENDPOINTS.auth.signUp, body),

  logout: () => api.get(ENDPOINTS.auth.logout),

  /** Emails a 6-digit OTP for the password reset. */
  forgotPassword: (email: string) => api.post(ENDPOINTS.auth.forgotPassword, { email }),

  /** Verifies an emailed OTP (sign-up verification and password reset). */
  verifyOtp: (body: { email: string; otp: string }) => api.post<VerifyOtpResponse>(ENDPOINTS.auth.verifyOtp, body),

  resendEmailOtp: (email: string) => api.post(ENDPOINTS.auth.resendEmailOtp, { email }),

  resetPassword: (body: ResetPasswordRequest) => api.post(ENDPOINTS.auth.resetPassword, body),
};
