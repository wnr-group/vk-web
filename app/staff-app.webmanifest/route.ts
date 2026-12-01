import { getSiteSettings } from "@/lib/services/settings";

export async function GET() {
  const { images } = await getSiteSettings();
  const icon = images.logo;
  return Response.json(
    {
      name: "VK Works — Laxmi Wood Carvings",
      short_name: "VK Works",
      start_url: "/work",
      scope: "/work",
      display: "standalone",
      background_color: "#2b1810",
      theme_color: "#2b1810",
      icons: icon
        ? [
            { src: icon, sizes: "192x192", type: "image/jpeg" },
            { src: icon, sizes: "512x512", type: "image/jpeg" },
          ]
        : [],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
