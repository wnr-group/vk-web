export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  // Files shipped with the site (e.g. the imported catalogue in public/catalog) are stored as paths.
  if (key.startsWith("/") || /^https?:\/\//.test(key)) return key;
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, "") ?? "/media";
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}
