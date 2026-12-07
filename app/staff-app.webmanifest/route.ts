export async function GET() {
  return Response.json(
    {
      name: "VK Works — Lakshmi Wood Carvings",
      short_name: "VK Works",
      start_url: "/work",
      scope: "/work",
      display: "standalone",
      background_color: "#2b1810",
      theme_color: "#2b1810",
      icons: [
        { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
