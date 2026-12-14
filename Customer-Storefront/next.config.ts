import type { NextConfig } from "next";

/**
 * Uploaded images. NEXT_PUBLIC_STORAGE_URL points at /storage/store_documents/;
 * some images (category tiles, other `*_dir_name` folders) sit beside it, so
 * allow the whole parent /storage/ folder.
 */
const storageRoot = new URL("../", process.env.NEXT_PUBLIC_STORAGE_URL ?? "https://api.pantheia.com/storage/store_documents/");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    unoptimized: true,
    remotePatterns: [new URL(`${storageRoot.origin}${storageRoot.pathname}**`)],
  },
  /** The old second-marketplace registration URL (still in sent e-mails): open the India registration, keeping ?email=&user_id=&tkn=. */
  async redirects() {
    return [{ source: "/vendor-signup/create", destination: "/vendor-signup/india", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
