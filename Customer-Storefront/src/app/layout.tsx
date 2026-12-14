import { Suspense } from 'react';
import { env } from '@/config/env';
import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import { AppProviders } from '@/components/providers/app-providers';
import './globals.css';

/** Same typeface as the Angular app (Angular Material typography). */
const poppins = Poppins({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-poppins', display: 'swap' });

export const metadata: Metadata = {
  ...(env.siteUrl && { metadataBase: new URL(env.siteUrl) }),
  title: {
    default: 'Curemedz — Online Pharmacy & Multi-Retailer Medicine Storefront (India)',
    template: '%s | Curemedz',
  },
  description:
    "India's trusted multi-retailer online medicine platform for Patients. Compare same-salt brands, choose packing, and order medicines.",
  keywords: ['Curemedz', 'Online Pharmacy India', 'Buy Medicines Online', 'Same Salt Medicines'],
  other: { google: 'notranslate' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // translate="no": the site has its own English/Spanish switch, and browser
    // translation (Chrome/Google Translate) rewrites text React owns, breaking hydration.
    <html lang="en" translate="no" className={poppins.variable}>
      <body>
        {/* Providers read cookies (request-time data), so they stream inside this boundary. */}
        <Suspense>
          <AppProviders>{children}</AppProviders>
        </Suspense>
      </body>
    </html>
  );
}
