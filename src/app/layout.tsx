import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pixel Developer World",
  description: "An interactive pixel-art office that visualizes software development activity.",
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
