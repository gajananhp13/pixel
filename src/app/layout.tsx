import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/game/copy";

// Pixel font for titles, buttons and HUD numbers. next/font self-hosts it at
// build time, so the game makes no font requests at runtime.
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel", display: "swap" });

export const metadata: Metadata = {
  title: BRAND.product,
  description: BRAND.description,
};

export const viewport: Viewport = {
  themeColor: "#f4f1fb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pixel.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
