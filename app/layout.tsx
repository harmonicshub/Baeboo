import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { title: "Baeboo", description: "Bae to Boos and Boo to Baes" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-zinc-900 antialiased dark:bg-[#212121] dark:text-zinc-100">{children}</body>
    </html>
  );
}
