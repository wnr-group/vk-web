import type { MetadataRoute } from "next";
import { siteUrlOrLocal } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrlOrLocal();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/work", "/staff", "/api", "/style-guide", "/t/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
