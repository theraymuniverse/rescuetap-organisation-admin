import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root (a stray package-lock.json exists in a parent folder).
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
