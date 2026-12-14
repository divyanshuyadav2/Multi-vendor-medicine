import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/LoginForm";
import { LoginFrame } from "@/features/auth/LoginFrame";

export const metadata: Metadata = { title: "Login" }; // the tab said "Login" in the old admin too

export default function LoginPage() {
  return (
    <LoginFrame>
      <LoginForm />
    </LoginFrame>
  );
}
