import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.102", "192.168.1.105", "192.168.1.106"],
  pageExtensions: ["js", "jsx", "ts", "tsx", "md", "mdx"],
  devIndicators: false,
  experimental: {
    agentUpgrade: "security",
  },
  async redirects() {
    return [
      { source: "/work/saloon-booking", destination: "/work/salon-booking", permanent: true },
    ];
  },
};

export default createMDX()(nextConfig);
