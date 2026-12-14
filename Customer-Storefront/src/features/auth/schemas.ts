import { z } from 'zod';
import { DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import { isValidPhoneLength } from '@/lib/phone-rules';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_SIGN_UP_AGE = 18;
export const OTP_LENGTH = 6;

export const PASSWORD_RULES_MESSAGE =
  'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number and one special character.';

const PASSWORD_MISMATCH_MESSAGE = 'New Password and Confirm Password must match.';

const email = z.string().trim().min(1, 'Email is required').regex(EMAIL_REGEX, 'Email must be a valid email address');

/** Same rules as the Angular PasswordStrengthValidator. */
export function isStrongPassword(value: string) {
  return value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value) && /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(value);
}

const strongPassword = z.string().min(1, 'Password is required').refine(isStrongPassword, PASSWORD_RULES_MESSAGE);

const otp = z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), 'Please fill the OTP correctly!');

export function ageOn(dateOfBirth: string, today = new Date()) {
  const dob = new Date(dateOfBirth);
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export const loginSchema = z.object({
  /** Email or phone number. */
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'Non - binary / third gender', label: 'Non - binary / third gender' },
  { value: 'other', label: 'Other' },
  { value: 'prefer not to say', label: 'Prefer not to say' },
] as const;

export const signUpSchema = z
  .object({
    first_name: z.string().trim().min(1, 'First Name is required'),
    last_name: z.string().trim().min(1, 'Last Name is required'),
    gender: z.string().min(1, 'Gender is required'),
    dob: z
      .string()
      .min(1, 'Date of Birth is required')
      .refine((value) => !Number.isNaN(Date.parse(value)) && ageOn(value) >= MIN_SIGN_UP_AGE, `You must be at least ${MIN_SIGN_UP_AGE} years old`),
    email,
    calling_code: z.string().min(1),
    mobile: z.string().min(1, 'Please enter Phone Number').regex(/^\d+$/, 'Please enter a valid Phone Number'),
    password: strongPassword,
    password_confirmation: z.string().min(1, 'Password confirmation is required'),
  })
  // Length depends on the country (Panama: 8 digits). `when` shows it while other fields are still invalid.
  .refine((v) => isValidPhoneLength(v.calling_code, v.mobile), {
    path: ['mobile'],
    message: 'Please enter a valid Phone Number',
    when: ({ value }) => {
      const v = value as Partial<Record<'calling_code' | 'mobile', unknown>>;
      return typeof v.calling_code === 'string' && typeof v.mobile === 'string' && /^\d+$/.test(v.mobile);
    },
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: PASSWORD_MISMATCH_MESSAGE,
  });
export type SignUpValues = z.infer<typeof signUpSchema>;

export const SIGN_UP_DEFAULTS: SignUpValues = {
  first_name: '',
  last_name: '',
  gender: '',
  dob: '',
  email: '',
  calling_code: DEFAULT_DIAL_CODE,
  mobile: '',
  password: '',
  password_confirmation: '',
};

/** Email or phone number (Angular only required a value). */
export const forgotPasswordEmailSchema = z.object({ email: z.string().trim().min(1, 'Email is required') });
export type ForgotPasswordEmailValues = z.infer<typeof forgotPasswordEmailSchema>;

export const otpSchema = z.object({ otp });
export type OtpValues = z.infer<typeof otpSchema>;

export const resetPasswordSchema = z
  .object({
    password: strongPassword,
    confirm_password: z.string().min(1, 'Confirm Password is required'),
  })
  .refine((v) => v.password === v.confirm_password, {
    path: ['confirm_password'],
    message: PASSWORD_MISMATCH_MESSAGE,
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/** Also the vendor sign-up wording. */
export const CHANGE_PASSWORD_RULES_MESSAGE =
  'Password must be a minimum of eight characters long and must contain at least the following: one uppercase letter, one lowercase letter, one number and one special character';

/** My Account > Password (Angular: change-password component). */
export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Please enter Current Password'),
    password: z.string().refine(isStrongPassword, CHANGE_PASSWORD_RULES_MESSAGE),
    password_confirmation: z.string().min(1, 'Password confirmation is required'),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: PASSWORD_MISMATCH_MESSAGE,
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
