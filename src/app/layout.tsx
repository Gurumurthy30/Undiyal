import type { Metadata, Viewport } from "next";
import {
  Newsreader,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plus-jakarta-sans",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-newsreader",
});

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-noto-sans-tamil",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-noto-sans-devanagari",
});

export const metadata: Metadata = {
  title: "Undiyal (உண்டியல்) — AI Money & Savings Workspace",
  description:
    "Executive-grade, deterministic integer-paise money & savings workspace powered by Sarvam AI.",
};

export const viewport: Viewport = {
  themeColor: "#F4F5F7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontClasses = [
    plusJakartaSans.variable,
    newsreader.variable,
    notoSansTamil.variable,
    notoSansDevanagari.variable,
  ].join(" ");

  return (
    <html lang="en" className={fontClasses}>
      <body className="font-sans bg-[#F4F5F7] text-[#111827] antialiased selection:bg-[#EEF2FF] selection:text-[#4F46E5]">
        {children}
      </body>
    </html>
  );
}
