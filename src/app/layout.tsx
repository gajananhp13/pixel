import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/game/copy";
import { SETTINGS_KEY } from "@/runtime/settingsKey";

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

// Restores night mode before the first paint, so a saved choice never flashes white.
const THEME_SCRIPT = `(function(){try{if(JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"{}").night)document.documentElement.setAttribute("data-theme","night")}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="day" className={pixel.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
