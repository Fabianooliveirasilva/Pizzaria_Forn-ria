import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  images: { qualities: [60, 75] },
};

export default nextConfig;
