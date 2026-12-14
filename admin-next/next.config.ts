import type { NextConfig } from "next";

// Legacy URL redirects live in src/proxy.ts (see src/core/routing/legacyRoutes.ts for why).
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
