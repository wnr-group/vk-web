export type SniffedImage = { ext: "jpg" | "png" | "webp" | "avif"; type: string };

export function sniffImage(bytes: Uint8Array): SniffedImage | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return { ext: "jpg", type: "image/jpeg" };
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", type: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12)))
    return { ext: "avif", type: "image/avif" };
  return null;
}

export const MEDIA_FOLDERS = ["products", "banners", "site", "categories", "stories"] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

export const MAX_MEDIA_BYTES = 4 * 1024 * 1024;

export type OrderFileKind = { ext: "jpg" | "png" | "pdf"; type: string };

export function sniffOrderFile(bytes: Uint8Array): OrderFileKind | null {
  const image = sniffImage(bytes);
  if (image?.ext === "jpg" || image?.ext === "png") return { ext: image.ext, type: image.type };
  if (String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-")
    return { ext: "pdf", type: "application/pdf" };
  return null;
}

export const ORDER_FILE_TYPES: Record<string, OrderFileKind["ext"]> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};
export const MAX_ORDER_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_ORDER_FILES = 5;
export const ORDER_FILE_KEY = /^orders\/[0-9a-f-]{36}\.(jpg|png|pdf)$/;

export function orderFileKey(id: string, ext: OrderFileKind["ext"]) {
  return `orders/${id}.${ext}`;
}

export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
export const VIDEO_KEY = /^banners\/[0-9a-f-]{36}\.mp4$/;

export function isMp4(head: Uint8Array) {
  return head.length >= 8 && String.fromCharCode(...head.slice(4, 8)) === "ftyp";
}

export const MEDIA_IMAGE_KEY =
  /^(products|banners|site|categories|stories)\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(jpg|jpeg|png|webp|avif)$/;
