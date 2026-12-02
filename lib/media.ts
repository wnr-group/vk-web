export function mediaUrl(key: string | null | undefined): string | null {
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, "");
  if (!key || !base) return null;
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}
