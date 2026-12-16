import type { Metadata } from "next";
import { SITE_TOOL_CONFIGS } from "@arbin/site-tool-ui";

import "./globals.css";

const toolKey = process.env.NEXT_PUBLIC_TOOL_ID || "humanizer";
const cfg = SITE_TOOL_CONFIGS[toolKey] || SITE_TOOL_CONFIGS.humanizer;

export const metadata: Metadata = {
  title: cfg.brand,
  description: typeof cfg.tagline === "string" ? cfg.tagline : cfg.tagline.en,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=IBM+Plex+Sans:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
