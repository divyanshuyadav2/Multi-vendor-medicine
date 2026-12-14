import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/ForgotPasswordForm";
import { LoginFrame } from "@/features/auth/LoginFrame";

export const metadata: Metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return (
    <LoginFrame layout="forgot" title="Forgot Password!" subtitle="Forgot-Password with CureMedz.">
      <ForgotPasswordForm />
    </LoginFrame>
  );
}
