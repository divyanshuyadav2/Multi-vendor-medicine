import type { Metadata } from "next";
import { LoginFrame } from "@/features/auth/LoginFrame";
import { ResetPasswordForm } from "@/features/auth/ResetPasswordForm";
import { RouteParams } from "@/shared/routing/RouteParams";

export const metadata: Metadata = { title: "Reset Password" };

export default function ResetPasswordPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    // the old reset page kept the "Forgot Password!" title block, so it does here
    <LoginFrame layout="reset" title="Forgot Password!" subtitle="Forgot-Password with CureMedz.">
      <RouteParams params={params}>
        {({ id }) => <ResetPasswordForm userId={Number(id)} />}
      </RouteParams>
    </LoginFrame>
  );
}
