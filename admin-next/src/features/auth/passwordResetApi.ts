import { unwrapEnvelope } from "@/core/api";
import { http } from "@/core/auth";

interface Answer {
  status: boolean;
  message?: string;
}

/** Step 1: emails a 6 digit code. */
export async function requestResetCode(email: string) {
  return unwrapEnvelope(await http.post<Answer>("forget_password", { email }));
}

/** Step 2: checks the code. The answer holds the one-time token the last step needs. */
export async function verifyResetCode(email: string, otp: string) {
  return unwrapEnvelope(
    await http.post<Answer & { user_id: number; reset_token: string }>("verify_otp", {
      email,
      otp,
    }),
  );
}

/** Step 3: sets the new password. */
export async function resetPassword(input: {
  user_id: number;
  reset_token: string;
  password: string;
  confirm_password: string;
}) {
  return unwrapEnvelope(await http.post<Answer>("reset_password", input));
}
