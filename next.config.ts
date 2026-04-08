import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true, // next/image requires unoptimized for static exports
  },
  basePath: "/cv-media-pipe-demo",
};

export default nextConfig;
