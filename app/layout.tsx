import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { getSiteSettings } from "@/lib/services/settings";
import { site } from "@/lib/site";
import "./globals.css";
import { siteUrlOrLocal } from "@/lib/site-url";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

const siteUrl = siteUrlOrLocal();

export async function generateMetadata(): Promise<Metadata> {
  const { images } = await getSiteSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${site.brand} — ${site.tagline}`, template: `%s | ${site.brand}` },
    description: site.description,
    icons: images.logo ? { icon: images.logo, apple: images.logo } : undefined,
    openGraph: {
      siteName: site.brand,
      locale: "en_IN",
      type: "website",
      images: images.logo ? [images.logo] : [],
    },
  };
}

export const viewport: Viewport = { themeColor: "#2b1810" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
