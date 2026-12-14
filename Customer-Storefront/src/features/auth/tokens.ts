import { decodeParam, encodeParam } from '@/lib/crypto';

/**
 * Payloads carried in the encrypted URL segment of /verify-email/:token and
 * /reset-password/:token. Shapes match the Angular app so tokens it (or the
 * admin panel) generated still work.
 */

export const VERIFY_EMAIL_FLOW = {
  customerSignUp: 1,
  vendorSignUp: 2,
} as const;

export interface VerifyEmailToken {
  user_id: number | null;
  email: string;
  type: (typeof VERIFY_EMAIL_FLOW)[keyof typeof VERIFY_EMAIL_FLOW];
}

export function encodeVerifyEmailToken(data: VerifyEmailToken) {
  return encodeParam(data);
}

export function decodeVerifyEmailToken(token: string): VerifyEmailToken | null {
  const data = decodeParam<Partial<VerifyEmailToken>>(token);
  if (!data || typeof data.email !== 'string' || !data.email) return null;
  return {
    email: data.email,
    user_id: data.user_id ?? null,
    type: data.type === VERIFY_EMAIL_FLOW.vendorSignUp ? 2 : 1,
  };
}

/** The reset token is just the encoded user id. */
export function encodeResetPasswordToken(userId: number | string) {
  return encodeParam(userId);
}

export function decodeResetPasswordToken(token: string): number | string | null {
  const userId = decodeParam<unknown>(token);
  return typeof userId === 'number' || (typeof userId === 'string' && userId !== '') ? userId : null;
}
