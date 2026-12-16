/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@arbin/site-tool-ui", "@arbin/commerce-sdk"],
  // 多站并行 `next dev` 时避免抢同一个 .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
