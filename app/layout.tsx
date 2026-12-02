import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { getSiteSettings } from "@/lib/services/settings";
import { site } from "@/lib/site";
import "./globals.css";
import { siteUrlOrLocal } from "@/lib/site-url";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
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

export const viewport: Viewport = { themeColor: "#2c1b10" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${instrument.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
