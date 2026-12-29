import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import type { ReactNode } from "react";
import { Nav } from "@/components/nav";
import { PwaInstall } from "@/components/pwa-install";
import "./globals.css";

const sora = Sora({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "VYORA — Every Story Has a World",
  description: "Short drama series and standalone short films.",
  applicationName: "VYORA",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "VYORA",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = { themeColor: "#090910", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sora.className} relative min-h-dvh`}>
        <Nav />
        <main className="mx-auto max-w-6xl px-5 pb-28 pt-8">{children}</main>
        <PwaInstall />
      </body>
    </html>
  );
}
