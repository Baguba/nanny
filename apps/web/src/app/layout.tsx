import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["SOFT", "WONK"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Adera — Trusted nannies & housemaids in Ethiopia",
    template: "%s · Adera",
  },
  description:
    "Adera connects Ethiopian families with verified nannies and housemaids. Verified IDs, secure ETB payments, real reviews.",
  openGraph: {
    siteName: "Adera",
    type: "website",
    locale: "en_ET",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d241c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body>{children}</body>
    </html>
  );
}
