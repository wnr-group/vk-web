"use client";

import { put } from "@/components/site/order-file-upload";
import { MAX_VIDEO_BYTES, type MediaFolder } from "@/lib/files";
import { mediaUrl } from "@/lib/media";

const MAX_SIDE: Record<MediaFolder, number> = {
  products: 1600,
  categories: 1600,
  site: 2000,
  banners: 2400,
  stories: 1800,
};

async function resize(file: File, maxSide: number): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.85),
  );
  if (webp && webp.type === "image/webp") return webp;
  return (
    (await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85))) ??
    file
  );
}

export type UploadedImage = { key: string; url: string };

export async function uploadImage(file: File, folder: MediaFolder): Promise<UploadedImage> {
  const blob = await resize(file, MAX_SIDE[folder]);
  const body = new FormData();
  body.set(
    "file",
    blob,
    file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/webp" ? ".webp" : ".jpg"),
  );
  body.set("folder", folder);
  const res = await fetch("/api/admin/uploads", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as Partial<UploadedImage> & { error?: string };
  if (!res.ok || !data.key || !data.url) throw new Error(data.error ?? "Upload failed");
  return { key: data.key, url: data.url };
}

export async function uploadVideo(
  file: File,
  onProgress: (pct: number) => void = () => {},
): Promise<UploadedImage> {
  if (file.type !== "video/mp4") throw new Error("Upload an MP4 video.");
  if (file.size > MAX_VIDEO_BYTES) throw new Error("That video is larger than 30 MB.");
  const res = await fetch("/api/admin/uploads/video", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: file.type, size: file.size }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    key?: string;
    uploadUrl?: string;
    error?: string;
  };
  if (!res.ok || !data.key || !data.uploadUrl) throw new Error(data.error ?? "Upload failed");
  await put(data.uploadUrl, file, file.type, onProgress);
  return { key: data.key, url: mediaUrl(data.key)! };
}
