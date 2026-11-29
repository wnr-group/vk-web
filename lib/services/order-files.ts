import "server-only";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { MAX_ORDER_FILE_BYTES, ORDER_FILE_TYPES, orderFileKey, sniffOrderFile } from "@/lib/files";
import {
  BUCKETS,
  createSignedUploadUrl,
  createSignedUrl,
  readObjectStart,
  removeFiles,
} from "@/lib/storage";

export class OrderFileError extends Error {}

export async function signOrderUpload(contentType: string, size: number) {
  const ext = ORDER_FILE_TYPES[contentType];
  if (!ext) throw new OrderFileError("Only JPG, PNG or PDF files can be uploaded.");
  if (!Number.isFinite(size) || size <= 0) throw new OrderFileError("That file is empty.");
  if (size > MAX_ORDER_FILE_BYTES) throw new OrderFileError("That file is larger than 10 MB.");
  const key = orderFileKey(randomUUID(), ext);
  return { key, uploadUrl: await createSignedUploadUrl(BUCKETS.private, key) };
}

export type VerifiedFile = {
  key: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
};

export async function verifyOrderFiles(
  files: { key: string; name: string }[],
): Promise<VerifiedFile[]> {
  if (files.length === 0) return [];
  const keys = files.map((f) => f.key);
  if (new Set(keys).size !== keys.length)
    throw new OrderFileError("The same file was attached twice.");
  const claimed = await prisma.attachment.count({ where: { key: { in: keys } } });
  if (claimed > 0) throw new OrderFileError("Please re-attach your files and try again.");
  return Promise.all(
    files.map(async (f) => {
      const object = await readObjectStart(BUCKETS.private, f.key);
      if (!object)
        throw new OrderFileError(
          `“${f.name}” didn't finish uploading. Remove it and attach it again.`,
        );
      const kind = sniffOrderFile(object.head);
      if (!kind || !f.key.endsWith(`.${kind.ext}`))
        throw new OrderFileError(`“${f.name}” is not a JPG, PNG or PDF file.`);
      if (object.size > MAX_ORDER_FILE_BYTES)
        throw new OrderFileError(`“${f.name}” is larger than 10 MB.`);
      return { key: f.key, fileName: f.name, contentType: kind.type, sizeBytes: object.size };
    }),
  );
}

export async function signedAttachmentUrl(key: string, fileName: string, download = false) {
  return createSignedUrl(BUCKETS.private, key, 300, download ? fileName : undefined);
}

export async function cleanupUnclaimedUploads() {
  try {
    const rows = await prisma.$queryRaw<{ name: string }[]>`
      SELECT o.name FROM storage.objects o
      WHERE o.bucket_id = ${BUCKETS.private}
        AND o.name LIKE 'orders/%'
        AND o.created_at < now() - interval '24 hours'
        AND NOT EXISTS (SELECT 1 FROM attachments a WHERE a.key = o.name)
      LIMIT 100`;
    if (rows.length)
      await removeFiles(
        BUCKETS.private,
        rows.map((r) => r.name),
      );
  } catch (error) {
    console.error("cleanupUnclaimedUploads failed", error);
  }
}
