import type { Metadata } from "next";
import { Inter, Cairo } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "PDF Tool Suite | أداة PDF — 22 Professional PDF Tools",
  description:
    "Ultimate PDF toolkit: Merge, Split, Compress, Watermark, Protect, Sign, OCR, AI Summary, Convert to Word/Excel/HTML, N-up, Page Numbers, and more. 100% free, private, client-side.",
  keywords: [
    "PDF", "PDF tools", "merge PDF", "split PDF", "compress PDF", "watermark PDF",
    "protect PDF", "PDF to Word", "PDF to Excel", "PDF to HTML", "OCR PDF",
    "AI summary", "sign PDF", "rotate PDF", "N-up PDF", "page numbers",
    "أداة PDF", "دمج ملفات PDF", "تقسيم PDF", "ضغط PDF",
  ],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairo.variable} antialiased`}
        style={{ fontFamily: "var(--font-inter), var(--font-cairo), sans-serif" }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}