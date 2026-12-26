import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "@/game/copy";

export const metadata: Metadata = {
  title: BRAND.product,
  description: BRAND.description,
};

export const viewport: Viewport = {
  themeColor: "#08070c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
