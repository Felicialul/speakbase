import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { APP_CONFIG } from "@/lib/app-config";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${APP_CONFIG.name} · ${APP_CONFIG.subtitle}`,
    template: `%s · ${APP_CONFIG.name}`,
  },
  description: APP_CONFIG.tagline,
  applicationName: APP_CONFIG.name,
  manifest: `${basePath}/manifest.webmanifest`,
  openGraph: {
    type: "website",
    title: `${APP_CONFIG.name} · ${APP_CONFIG.subtitle}`,
    description: APP_CONFIG.slogan,
  },
  twitter: {
    card: "summary",
    title: `${APP_CONFIG.name} · ${APP_CONFIG.subtitle}`,
    description: APP_CONFIG.tagline,
  },
  icons: {
    icon: `${basePath}/favicon.svg`,
    shortcut: `${basePath}/favicon.svg`,
    apple: `${basePath}/icons/apple-touch-icon.png`,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_CONFIG.name,
  },
};

export const viewport: Viewport = {
  themeColor: "#3f6f62",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth">
      <body>
        <PwaProvider basePath={basePath}>
          <AppShell>{children}</AppShell>
        </PwaProvider>
      </body>
    </html>
  );
}
