import type { MetadataRoute } from "next";
import { listCategories, listPublishedSlugs } from "@/lib/services/catalog";
import { siteUrlOrLocal } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrlOrLocal();
  const [slugs, categories] = await Promise.all([listPublishedSlugs(), listCategories()]);
  const pages = ["", "/about", "/products", "/contact", "/custom-made", "/track"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));
  return [
    ...pages,
    ...categories
      .filter((c) => c.count > 0)
      .map((c) => ({
        url: `${base}/products?category=${c.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ...slugs.map((slug) => ({
      url: `${base}/products/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
