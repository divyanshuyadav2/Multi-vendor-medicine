import { cacheLife } from "next/cache";
import { Roboto } from "next/font/google";
import Link from "next/link";
import "./legacyLogin.css";

// The old admin's font (it loaded Roboto 300 to 500 and let the browser make the bold ones).
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700"], display: "swap" });

/** This year, for the copyright line. Cached (and refreshed daily) because Next does not let a page read the clock while
 * it is being prerendered. */
async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/**
 * Which of the old sign-in screens this is. They differ in small spacing and in where the lines under the form sit:
 *  - `login`: card body without top padding, the copyright inside the card;
 *  - `forgot`: a lower page, "Remember It ?" and the copyright below the card;
 *  - `reset`: the form padded as in the login, "Remember It ?" and the copyright at the end of the card.
 */
export type AuthLayout = "login" | "forgot" | "reset";

/** The page of an old-style sign-in screen: home icon in the corner, logo, then the card with the navy title block and the
 * form (children). Styled by `legacyLogin.css`. */
export async function LoginFrame({
  children,
  layout = "login",
  title = "Welcome Back!",
  subtitle = "Sign in to continue to Curemedz.",
}: {
  children: React.ReactNode;
  layout?: AuthLayout;
  title?: string;
  subtitle?: string;
}) {
  const year = await currentYear();
  const note = (
    <div className="note">
      {layout !== "login" && (
        <p>
          Remember It ?{" "}
          <Link href="/login" className="link-primary">
            Sign In here
          </Link>
        </p>
      )}
      <p>© {year} Curemedz.</p>
    </div>
  );
  return (
    <main
      className={`legacy-login ${layout === "forgot" ? "legacy-login--wide" : ""} ${roboto.className}`}
    >
      <div className="home-btn" aria-hidden>
        {/* Font Awesome "home" (the old icon) */}
        <svg viewBox="0 0 576 512" focusable="false">
          <path d="M280.37 148.26L96 300.11V464a16 16 0 0 0 16 16l112.06-.29a16 16 0 0 0 15.92-16V368a16 16 0 0 1 16-16h64a16 16 0 0 1 16 16v95.64a16 16 0 0 0 16 16.05L464 480a16 16 0 0 0 16-16V300L295.67 148.26a12.19 12.19 0 0 0-15.3 0zM571.6 251.47L488 182.56V44.05a12 12 0 0 0-12-12h-56a12 12 0 0 0-12 12v72.61L318.47 43a48 48 0 0 0-61 0L4.34 251.47a12 12 0 0 0-1.6 16.9l25.5 31A12 12 0 0 0 45.15 301l235.22-193.74a12.19 12.19 0 0 1 15.3 0L530.9 301a12 12 0 0 0 16.9-1.6l25.5-31a12 12 0 0 0-1.7-16.93z" />
        </svg>
      </div>
      <div className="container">
        <div className="row">
          <div className="col">
            <div className="loginLogo">
              {/* eslint-disable-next-line @next/next/no-img-element -- the old logo at its own size (254 x 123) */}
              <img
                className="logo-img"
                src="/images/curemedz-logo.png"
                alt="Curemedz"
                width={230}
                height={59}
              />
            </div>
            <div className="card">
              <div className="lg-headng">
                <h3>{title}</h3>
                <span>{subtitle}</span>
              </div>
              <div className={`card-body ${layout === "login" ? "" : "card-body--full"}`}>
                {layout === "forgot" ? (
                  children
                ) : (
                  <div className="card-inner">
                    {children}
                    {note}
                  </div>
                )}
              </div>
            </div>
            {layout === "forgot" && note}
          </div>
        </div>
      </div>
    </main>
  );
}
