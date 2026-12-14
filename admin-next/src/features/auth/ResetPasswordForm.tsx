"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { resetPassword } from "./passwordResetApi";
import { useResetFlow } from "./resetFlow";
import { newPasswordSchema, type NewPasswordValues } from "./resetSchemas";

const BACK_TO_LOGIN_MS = 4000; // the old screen showed "password changed" for four seconds

// The old tooltips' words.
const STRENGTH =
  "Password must be a minimum of eight characters long and must contain at least the following; one uppercase letter, one lowercase letter, one number and one special character.";
const MISMATCH = "The confirmed password must match the new password";

/** The last step, as in the old admin: choose a new password. It only works right after the code was verified in this
 * tab (the one-time token is held in memory, see `resetFlow`). */
export function ResetPasswordForm({ userId }: { userId: number }) {
  const router = useRouter();
  const flow = useResetFlow();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (!changed) return;
    const timer = setTimeout(() => router.replace("/login"), BACK_TO_LOGIN_MS);
    return () => clearTimeout(timer);
  }, [changed, router]);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirm_password: "" },
    mode: "onTouched",
  });

  // (once the password is changed the token is used up, but the green line must stay until the move to the login)
  if (!changed && (flow.userId !== userId || !flow.resetToken)) {
    return (
      <div>
        <div role="alert" className="alert alert-danger">
          This link is not valid any more. Ask for a new code to reset your password.
        </div>
        <Link href="/forgot-password" className="link-primary">
          Forgot password
        </Link>
      </div>
    );
  }
  const token = flow.resetToken ?? "";

  async function onSubmit(values: NewPasswordValues) {
    setMessage(null);
    setBusy(true);
    try {
      const answer = await resetPassword({ user_id: userId, reset_token: token, ...values });
      flow.clear();
      setMessage({
        ok: true,
        text: answer.message ?? "Password changed successfully, Please Login.",
      });
      setChanged(true);
    } catch (error) {
      setMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong.",
      });
      setBusy(false);
    }
  }

  // one strength note for every rule that fails (the old screen had a single one); "required" keeps its own word
  const passwordNote =
    errors.password &&
    (errors.password.message === "Password is required" ? "Password is required" : STRENGTH);
  const confirmNote =
    errors.confirm_password &&
    (getValues("confirm_password") === "" ? "Confirm Password is required" : MISMATCH);

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      {message && (
        <div role="alert" className={`alert ${message.ok ? "alert-success" : "alert-danger"}`}>
          {message.text}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="password">New Password</label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="Password"
          className={`form-control${errors.password ? " is-invalid" : ""}`}
          aria-invalid={!!errors.password}
          {...register("password")}
        />
        {passwordNote && <div className="invalid-tooltip">{passwordNote}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="confirm_password">Confirm Password </label>
        <input
          id="confirm_password"
          type="password"
          autoComplete="new-password"
          placeholder="Confirm password"
          className={`form-control${errors.confirm_password ? " is-invalid" : ""}`}
          aria-invalid={!!errors.confirm_password}
          {...register("confirm_password")}
        />
        {confirmNote && <div className="invalid-tooltip">{confirmNote}</div>}
      </div>

      <div style={{ marginTop: "1rem" }}>
        <button className="login__button" type="submit" disabled={busy}>
          {busy && <Loader aria-hidden />}
          Reset Password
        </button>
      </div>
    </form>
  );
}
