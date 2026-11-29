export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, "") ?? "/media";
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}
