import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Room and event photos are uploaded to Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" }],
  },
  experimental: {
    // Server Actions accept 1 MB by default; photos need a bit more.
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
