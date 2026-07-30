import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SpeakBase · 英文面试弹药库",
    template: "%s · SpeakBase",
  },
  description: "整理真实经历、打磨英文回答、录音练到自然表达。",
  openGraph: {
    type: "website",
    title: "SpeakBase · 英文面试弹药库",
    description: "把英文面试材料，练成能自然说出来的话。",
    images: [{ url: `${basePath}/og.png`, width: 1536, height: 1024, alt: "SpeakBase 英文面试练习工作台" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SpeakBase · 英文面试弹药库",
    description: "故事、回答、录音练习，都沉淀在你的浏览器中。",
    images: [`${basePath}/og.png`],
  },
  icons: {
    icon: `${basePath}/favicon.svg`,
    shortcut: `${basePath}/favicon.svg`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
