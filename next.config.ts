import type { NextConfig } from "next";

const storageOrigin = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");

const storageBrowserOrigin = (process.env.STORAGE_BROWSER_ORIGIN ?? "").replace(/\/+$/, "");

const mediaBaseUrl = (
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL ||
  (storageOrigin ? `${storageOrigin}/storage/v1/object/public/product-images` : "")
).replace(/\/+$/, "");

const mediaOrigin = /^https?:\/\//.test(mediaBaseUrl) ? new URL(mediaBaseUrl).origin : "";

function contentSecurityPolicy() {
  const storage = storageBrowserOrigin ? ` ${storageBrowserOrigin}` : "";
  const media = mediaOrigin ? ` ${mediaOrigin}` : "";
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${storage}${media}`,
    `media-src 'self' blob:${storage}${media}`,
    "font-src 'self' data:",
    `connect-src 'self'${storage} https://lumberjack.razorpay.com https://challenges.cloudflare.com`,
    "frame-src https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=(self)",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy() }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_MEDIA_BASE_URL: mediaBaseUrl },
  images: { unoptimized: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // The piece's address used the old "Laxmi" spelling (see renameBrandSlug in import-catalogue).
    return [
      {
        source: "/products/handmade-wooden-krishna-statue-wall-hanging-by-laxmi-wood-carvings-36",
        destination:
          "/products/handmade-wooden-krishna-statue-wall-hanging-by-lakshmi-wood-carvings-36",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    if (!storageOrigin) return [];
    return [
      {
        source: "/storage/v1/object/upload/sign/:path*",
        destination: `${storageOrigin}/storage/v1/object/upload/sign/:path*`,
      },
      {
        source: "/storage/v1/object/sign/:path*",
        destination: `${storageOrigin}/storage/v1/object/sign/:path*`,
      },
    ];
  },
  allowedDevOrigins: ["app", "web"],
  cacheComponents: true,
  experimental: { staleTimes: { dynamic: 900 } },
  partialPrefetching: true,
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
