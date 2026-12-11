import type { NextConfig } from "next";

// GitHub Pages 项目站点需要子路径（例如 /wrong-notebook）。
// 本地开发 / 根域名部署时留空即可。
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
