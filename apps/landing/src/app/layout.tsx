import type { Metadata } from "next";
import { SITE_DESCRIPTION, SITE_DISCORD_URL, SITE_GITHUB_URL, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const metadataBase = SITE_URL ? new URL(SITE_URL) : undefined;

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "AiAN Studio — Manhwa Production Workspace",
    template: "%s | AiAN Studio",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  keywords: [
    "manhwa translation",
    "Korean OCR",
    "webtoon translation",
    "manhwa typesetting",
    "local OCR",
    "comic cleanup",
    "desktop manhwa editor",
  ],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_US",
    ...(SITE_URL ? { url: SITE_URL } : {}),
    siteName: SITE_NAME,
    title: "AiAN Studio — Manhwa Production Workspace",
    description: SITE_DESCRIPTION,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AiAN Studio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AiAN Studio — Manhwa Production Workspace",
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
  category: "technology",
  ...(SITE_URL ? { alternates: { canonical: SITE_URL } } : {}),
  manifest: "/manifest.webmanifest",
  other: {
    "ai:repository": SITE_GITHUB_URL,
    ...(SITE_DISCORD_URL ? { "ai:community": SITE_DISCORD_URL } : {}),
    "ai:license": "MIT",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body>{children}</body>
    </html>
  );
}
