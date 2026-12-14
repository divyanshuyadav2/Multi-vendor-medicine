"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/core/api";
import { getSessionUser, login } from "@/core/auth";
import { firstAllowedPath } from "@/shared/layout/menu/access";
import { loginSchema, type LoginValues } from "./loginSchema";

const REDIRECT_MS = 1000; // the old screen showed its "logged-in" line for a second before moving on

/** Font Awesome "eye" and "eye-slash", the icons the old password field used. */
const EYE =
  "M572.52 241.4C518.29 135.59 410.93 64 288 64S57.68 135.64 3.48 241.41a32.35 32.35 0 0 0 0 29.19C57.71 376.41 165.07 448 288 448s230.32-71.64 284.52-177.41a32.35 32.35 0 0 0 0-29.19zM288 400a144 144 0 1 1 144-144 143.93 143.93 0 0 1-144 144zm0-240a95.31 95.31 0 0 0-25.31 3.79 47.85 47.85 0 0 1-66.9 66.9A95.78 95.78 0 1 0 288 160z";
const EYE_SLASH =
  "M320 400c-75.85 0-137.25-58.71-142.9-133.11L72.2 185.82c-13.79 17.3-26.48 35.59-36.72 55.59a32.35 32.35 0 0 0 0 29.19C89.71 376.41 197.07 448 320 448c26.91 0 52.87-4 77.89-10.46L346 397.39a144.13 144.13 0 0 1-26 2.61zm313.82 58.1l-110.55-85.44a331.25 331.25 0 0 0 81.25-102.07 32.35 32.35 0 0 0 0-29.19C550.29 135.59 442.93 64 320 64a308.15 308.15 0 0 0-147.32 37.7L45.46 3.37A16 16 0 0 0 23 6.18L3.37 31.45A16 16 0 0 0 6.18 53.9l588.36 454.73a16 16 0 0 0 22.46-2.81l19.64-25.27a16 16 0 0 0-2.82-22.45zm-183.72-142l-39.3-30.38A94.75 94.75 0 0 0 416 256a94.76 94.76 0 0 0-121.31-92.21A47.65 47.65 0 0 1 304 192a46.64 46.64 0 0 1-1.54 10l-73.61-56.89A142.31 142.31 0 0 1 320 112a143.92 143.92 0 0 1 144 144c0 21.63-5.29 41.79-13.9 60.11z";
/** Material Design Icons "lock" (before "Forgot your password?"). */
const LOCK =
  "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z";

/**
 * The sign-in form, laid out as in the old admin (classes from `legacyLogin.css`): a field turns red with a red note
 * under it once it was left or the form was sent; a message line above the fields tells the result. Device verification
 * (the OTP pop-up) is still to come; forgot password is its own page.
 */
export function LoginForm() {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [shown, setShown] = useState(false); // is the password visible? (the old screen began hidden)
  const [redirecting, setRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), mode: "onTouched" });
  const busy = isSubmitting || redirecting;

  const onSubmit = handleSubmit(async (values) => {
    setMessage(null);
    try {
      await login(values);
      setRedirecting(true);
      setMessage({
        ok: true,
        text: "You have sucessfully logged-in. Please wait while redirecting...",
      });
      const user = getSessionUser();
      setTimeout(() => router.replace(user ? firstAllowedPath(user) : "/dashboard"), REDIRECT_MS);
    } catch (e) {
      setMessage({
        ok: false,
        text: e instanceof ApiError ? e.message : "Something went wrong. Please try again.",
      });
    }
  });

  return (
    <>
      <form onSubmit={onSubmit} noValidate>
        {message && (
          <div role="alert" className={`alert ${message.ok ? "alert-success" : "alert-danger"}`}>
            {message.text}
          </div>
        )}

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

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type={shown ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Password"
            className={`form-control${errors.password ? " is-invalid" : ""}`}
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <button
            type="button"
            className="input-group-addon"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? "Hide password" : "Show password"}
          >
            <svg viewBox={shown ? "0 0 576 512" : "0 0 640 512"} aria-hidden focusable="false">
              <path d={shown ? EYE : EYE_SLASH} />
            </svg>
          </button>
          {errors.password && <div className="invalid-tooltip">{errors.password.message}</div>}
        </div>

        <div style={{ marginTop: "1rem" }}>
          <button className="login__button" type="submit" disabled={busy}>
            {busy && <Loader aria-hidden />}
            Log In
          </button>
        </div>

        <div className="forgot">
          <Link href="/forgot-password">
            <svg viewBox="0 0 24 24" aria-hidden focusable="false">
              <path d={LOCK} />
            </svg>
            Forgot your password?
          </Link>
        </div>
      </form>
    </>
  );
}
