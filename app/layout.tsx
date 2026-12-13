import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";

const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const head = Fraunces({ subsets: ["latin"], variable: "--font-head", display: "swap", axes: ["SOFT", "opsz"] });

export const metadata: Metadata = {
  title: "Job search",
  description: "Your own daily job search.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Jobs", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#fbf8f3", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${body.variable} ${head.variable}`}>
      <body className="min-h-screen pb-24 sm:pb-0">{children}</body>
    </html>
  );
}
