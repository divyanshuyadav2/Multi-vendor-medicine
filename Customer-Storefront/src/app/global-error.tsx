'use client';

import { useEffect } from 'react';

/**
 * Last-resort screen when the root layout itself fails (no providers, styles
 * or translations are available here, so it is self-contained and bilingual).
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'Poppins, Arial, sans-serif', color: '#212529', background: '#fff' }}>
        <title>CureMedz</title>
        <main style={{ maxWidth: 560, margin: '0 auto', padding: '96px 16px', textAlign: 'center' }}>
          <h1 style={{ fontSize: 24, fontWeight: 600 }}>Something went wrong · Algo salió mal</h1>
          <p style={{ color: '#525252' }}>Please try again in a moment. · Inténtelo de nuevo en un momento.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{ background: '#006a63', color: '#fff', border: 0, borderRadius: 4, padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}
            >
              Try again · Reintentar
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full reload is the point: the root layout failed */}
            <a
              href="/"
              style={{ border: '1px solid #d5d9d9', borderRadius: 4, padding: '10px 20px', fontWeight: 600, color: '#212529', textDecoration: 'none' }}
            >
              Home · Inicio
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
