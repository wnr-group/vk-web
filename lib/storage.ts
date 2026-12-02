import "server-only";

export const BUCKETS = { media: "product-images", private: "private-files" } as const;
export type Bucket = (typeof BUCKETS)[keyof typeof BUCKETS];

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  mp4: "video/mp4",
  pdf: "application/pdf",
};

function serverUrl() {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error("Storage needs SUPABASE_URL. See .env.example.");
  return url.replace(/\/+$/, "");
}

function adminHeaders() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Storage writes need SUPABASE_SECRET_KEY. See .env.example.");
  return { apikey: key, Authorization: `Bearer ${key}` };
}

export function contentTypeFor(key: string) {
  return CONTENT_TYPES[key.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

export function safeObjectPath(key: string): string | null {
  const parts = key.split("/");
  if (!key || parts.some((p) => p === "" || p === "." || p === ".." || p.includes("\\")))
    return null;
  return parts.map(encodeURIComponent).join("/");
}

export type BucketOptions = { fileSizeLimit?: number; allowedMimeTypes?: string[] };

export async function ensureBucket(bucket: Bucket, isPublic: boolean, options: BucketOptions = {}) {
  const headers = { ...adminHeaders(), "Content-Type": "application/json" };
  const body = JSON.stringify({
    id: bucket,
    name: bucket,
    public: isPublic,
    ...(options.fileSizeLimit ? { file_size_limit: options.fileSizeLimit } : {}),
    ...(options.allowedMimeTypes ? { allowed_mime_types: options.allowedMimeTypes } : {}),
  });
  const existing = await fetch(`${serverUrl()}/storage/v1/bucket/${bucket}`, {
    headers,
    cache: "no-store",
  });
  if (existing.ok) {
    const update = await fetch(`${serverUrl()}/storage/v1/bucket/${bucket}`, {
      method: "PUT",
      headers,
      body,
    });
    if (!update.ok)
      throw new Error(`Could not update bucket ${bucket}: ${update.status} ${await update.text()}`);
    return;
  }
  const res = await fetch(`${serverUrl()}/storage/v1/bucket`, {
    method: "POST",
    headers,
    body,
  });
  if (!res.ok)
    throw new Error(`Could not create bucket ${bucket}: ${res.status} ${await res.text()}`);
}

export async function uploadFile(bucket: Bucket, key: string, bytes: Uint8Array) {
  const path = safeObjectPath(key);
  const type = contentTypeFor(key);
  if (!path || !type) throw new Error(`Invalid storage key: ${key}`);
  const res = await fetch(`${serverUrl()}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: {
      ...adminHeaders(),
      "Content-Type": type,
      "Cache-Control": "max-age=31536000",
      "x-upsert": "true",
    },
    body: new Uint8Array(bytes),
  });
  if (!res.ok) throw new Error(`Upload failed for ${key}: ${res.status} ${await res.text()}`);
}

export async function listFileNames(bucket: Bucket, folder: string) {
  const names = new Set<string>();
  const limit = 1000;
  for (let offset = 0; ; offset += limit) {
    const res = await fetch(`${serverUrl()}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: { ...adminHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix: folder,
        limit,
        offset,
        sortBy: { column: "name", order: "asc" },
      }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Could not list ${bucket}/${folder}: ${res.status}`);
    const rows = (await res.json()) as { name: string }[];
    for (const row of rows) names.add(`${folder}/${row.name}`);
    if (rows.length < limit) return names;
  }
}

export async function removeFiles(bucket: Bucket, keys: string[]) {
  if (keys.length === 0) return;
  const res = await fetch(`${serverUrl()}/storage/v1/object/${bucket}`, {
    method: "DELETE",
    headers: { ...adminHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: keys }),
  });
  if (!res.ok) throw new Error(`Delete failed: ${res.status} ${await res.text()}`);
}

function browserStorageUrl(relative: string) {
  const origin = process.env.STORAGE_BROWSER_ORIGIN?.replace(/\/+$/, "") ?? "";
  return `${origin}/storage/v1${relative.startsWith("/") ? relative : `/${relative}`}`;
}

export async function createSignedUploadUrl(bucket: Bucket, key: string) {
  const path = safeObjectPath(key);
  if (!path) throw new Error(`Invalid storage key: ${key}`);
  const res = await fetch(`${serverUrl()}/storage/v1/object/upload/sign/${bucket}/${path}`, {
    method: "POST",
    headers: adminHeaders(),
    cache: "no-store",
  });
  if (!res.ok)
    throw new Error(`Could not sign upload for ${key}: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { url?: string };
  if (!data.url) throw new Error("Storage returned no upload URL");
  return browserStorageUrl(data.url);
}

export async function createSignedUrl(
  bucket: Bucket,
  key: string,
  expiresIn: number,
  download?: string,
) {
  const path = safeObjectPath(key);
  if (!path) return null;
  const res = await fetch(`${serverUrl()}/storage/v1/object/sign/${bucket}/${path}`, {
    method: "POST",
    headers: { ...adminHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { signedURL?: string };
  if (!data.signedURL) return null;
  const url = browserStorageUrl(data.signedURL);
  return download === undefined ? url : `${url}&download=${encodeURIComponent(download)}`;
}

export async function readObjectStart(bucket: Bucket, key: string, bytes = 16) {
  const path = safeObjectPath(key);
  if (!path) return null;
  const res = await fetch(`${serverUrl()}/storage/v1/object/${bucket}/${path}`, {
    headers: { ...adminHeaders(), Range: `bytes=0-${bytes - 1}` },
    cache: "no-store",
  }).catch(() => null);
  if (!res?.ok) return null;
  const range = res.headers.get("content-range")?.match(/\/(\d+)$/);
  const head = new Uint8Array(await res.arrayBuffer());
  const size = range
    ? Number(range[1])
    : res.status === 200
      ? head.byteLength
      : Number(res.headers.get("content-length") ?? 0);
  return { head: head.slice(0, bytes), size };
}
