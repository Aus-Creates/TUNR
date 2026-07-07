import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  applicationName: "TUNR",
  title: {
    default: "TUNR | Automotive Systems & Tuning",
    template: "%s | TUNR",
  },
  description:
    "TUNR helps drivers and builders plan smarter repairs, custom builds, fitment guidance, compatibility decisions, and trusted vehicle data.",
  icons: {
    icon: [{ url: "/brand/tunr-favicon.png", type: "image/png" }],
    apple: [{ url: "/brand/tunr-favicon.png", type: "image/png" }],
  },
  openGraph: {
    title: "TUNR | Automotive Systems & Tuning",
    description:
      "Smart, trusted repairs and custom mods for everyone. Plan repairs, builds, fitment guidance, compatibility decisions, and trusted vehicle data.",
    siteName: "TUNR",
    type: "website",
    images: [
      {
        url: "/brand/tunr-og-image.png",
        width: 2048,
        height: 1120,
        alt: "TUNR Automotive Systems & Tuning brand identity",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TUNR | Automotive Systems & Tuning",
    description:
      "Smart, trusted repairs and custom mods for everyone. Plan repairs, builds, fitment guidance, compatibility decisions, and trusted vehicle data.",
    images: ["/brand/tunr-og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
