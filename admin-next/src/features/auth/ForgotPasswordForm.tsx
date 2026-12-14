"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { OTP_LENGTH, OtpBoxes } from "./OtpBoxes";
import { requestResetCode, verifyResetCode } from "./passwordResetApi";
import { emailSchema } from "./resetSchemas";
import { useResetFlow } from "./resetFlow";

/** How long the old screen showed the server's answer before going on (the code boxes, then the new-password page). */
const SHOW_ANSWER_MS = 3000;
const SHORT_ERROR_MS = 3000;

/**
 * Forgot password, as in the old admin: ask for a code by email ("Get OTP"), then type the six digits ("Verify OTP").
 * The server's answers show in a message line above the field. What the code step hands on (the user and the one-time
 * token) goes through memory only, see `resetFlow`.
 */
export function ForgotPasswordForm() {
  const router = useRouter();
  const setFlow = useResetFlow((s) => s.set);
  const [email, setEmail] = useState<string | null>(null); // set once the code was sent and the boxes are shown
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  async function sendCode({ email: typed }: { email: string }) {
    setMessage(null);
    setBusy(true);
    try {
      const answer = await requestResetCode(typed);
      setMessage({ ok: true, text: answer.message ?? "Your otp has been sent to your email." });
      later(() => {
        setMessage(null);
        setEmail(typed);
        setBusy(false);
      }, SHOW_ANSWER_MS);
    } catch (error) {
      setMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong.",
      });
      setBusy(false);
    }
  }

  async function checkCode() {
    const otp = digits.join("");
    if (otp.length !== OTP_LENGTH) {
      setMessage({ ok: false, text: "Please fill the OTP correctly!" });
      later(() => setMessage(null), SHORT_ERROR_MS);
      return;
    }
    setMessage(null);
    setBusy(true);
    try {
      const answer = await verifyResetCode(email!, otp);
      setFlow(answer.user_id, answer.reset_token);
      setMessage({ ok: true, text: answer.message ?? "OTP verified successfully." });
      later(() => router.push(`/reset-password/${answer.user_id}`), SHOW_ANSWER_MS);
    } catch (error) {
      setMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong.",
      });
      setDigits(Array(OTP_LENGTH).fill(""));
      setBusy(false);
    }
  }

  const alert = message && (
    <div role="alert" className={`alert ${message.ok ? "alert-success" : "alert-danger"}`}>
      {message.text}
    </div>
  );
  const button = (label: string) => (
    <div className="actions">
      <button className="login__button w-md" type="submit" disabled={busy}>
        {busy && <Loader aria-hidden />}
        {label}
      </button>
    </div>
  );

  return email === null ? (
    <form noValidate onSubmit={handleSubmit(sendCode)}>
      {alert}
      <div className="form-group">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          placeholder="Email"
          className={`form-control${errors.email ? " is-invalid" : ""}`}
          aria-invalid={!!errors.email}
          {...register("email")}
        />
        {errors.email && <div className="invalid-tooltip">{errors.email.message}</div>}
      </div>
      {button("Get OTP")}
    </form>
  ) : (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void checkCode();
      }}
    >
      {alert}
      <div className="form-group">
        <label>OTP</label>
        <OtpBoxes digits={digits} onChange={setDigits} />
      </div>
      {button("Verify OTP")}
    </form>
  );
}
