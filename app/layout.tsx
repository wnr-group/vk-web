import type { Metadata, Viewport } from "next";
import { preconnect } from "react-dom";
import { Inter, Instrument_Serif } from "next/font/google";
import { logos, site } from "@/lib/site";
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

const mediaOrigin = URL.canParse(process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "")
  ? new URL(process.env.NEXT_PUBLIC_MEDIA_BASE_URL!).origin
  : null;

// Favicons come from app/favicon.ico, app/icon.png and app/apple-icon.png.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${site.brand} — ${site.tagline}`, template: `%s | ${site.brand}` },
  description: site.description,
  openGraph: {
    siteName: site.brand,
    locale: "en_IN",
    type: "website",
    images: [
      { url: logos.og.src, width: logos.og.width, height: logos.og.height, alt: site.brand },
    ],
  },
};

export const viewport: Viewport = { themeColor: "#2c1b10" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  if (mediaOrigin) preconnect(mediaOrigin);
  return (
    <html lang="en-IN" className={`${inter.variable} ${instrument.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
