import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kampüs Pazarım", template: "%s · Kampüs Pazarım" },
  description: "Kampüsünde al, sat, pazarlık yap. Kargo yok, belirsizlik yok.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
