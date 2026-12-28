import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import type { ReactNode } from "react";
import { Nav } from "@/components/nav";
import "./globals.css";

const sora = Sora({ subsets: ["latin"] });

export const metadata: Metadata = { title: "VYORA", description: "Every Story Has a World." };
export const viewport: Viewport = { themeColor: "#090910", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sora.className} relative min-h-dvh`}>
        <Nav />
        <main className="mx-auto max-w-6xl px-5 pb-28 pt-8">{children}</main>
      </body>
    </html>
  );
}
