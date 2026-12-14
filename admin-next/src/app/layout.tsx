import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { Poppins } from "next/font/google";
import { QueryProvider } from "@/core/api";
import { DomTranslator, I18nProvider, LANGUAGE_COOKIE, parseLanguage } from "@/core/i18n";
import { ThemeProvider } from "@/core/theme/ThemeProvider";
import { ConfirmProvider } from "@/shared/confirm/ConfirmProvider";
import { AlertHost } from "@/shared/notify/AlertHost";
import { Toaster } from "@/shared/notify/Toaster";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Curemedz Admin",
  robots: { index: false, follow: false }, // admin panel: never indexed
};

/** Reads the saved language (request data, so it sits inside Suspense and does not block the page shell). */
async function WithLanguage({ children }: { children: React.ReactNode }) {
  const lang = parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
  return (
    <I18nProvider initial={lang}>
      {children}
      <DomTranslator />
    </I18nProvider>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <body>
        <Suspense fallback={null}>
          <WithLanguage>
            <ThemeProvider>
              <QueryProvider>
                <ConfirmProvider>{children}</ConfirmProvider>
              </QueryProvider>
              <Toaster />
              <AlertHost />
            </ThemeProvider>
          </WithLanguage>
        </Suspense>
      </body>
    </html>
  );
}
