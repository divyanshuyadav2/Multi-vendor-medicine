import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // src/config/env.ts requires these at import time.
    env: {
      NEXT_PUBLIC_API_URL: 'https://api.example.test/api/v1/',
      NEXT_PUBLIC_APP_NAME: 'TEST',
      NEXT_PUBLIC_REQUEST_ENCODE_KEY: 'test-key',
      NEXT_PUBLIC_STORAGE_URL: 'https://storage.example.test/',
    },
  },
});
