import { randomUUID } from "node:crypto";
import { getCurrentStaff } from "@/lib/auth/staff";
import { MAX_MEDIA_BYTES, MEDIA_FOLDERS, sniffImage, type MediaFolder } from "@/lib/files";
import { noStore } from "@/lib/http";
import { mediaUrl } from "@/lib/media";
import { BUCKETS, uploadFile } from "@/lib/storage";

export async function POST(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword) {
    return Response.json({ error: "Please log in again." }, { status: 401, headers: noStore });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const folder = form?.get("folder");
  if (
    !(file instanceof File) ||
    typeof folder !== "string" ||
    !MEDIA_FOLDERS.includes(folder as MediaFolder)
  ) {
    return Response.json(
      { error: "Choose an image to upload." },
      { status: 400, headers: noStore },
    );
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return Response.json(
      { error: "That image is larger than 4 MB." },
      { status: 413, headers: noStore },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind)
    return Response.json(
      { error: "Only JPG, PNG, WebP or AVIF images can be uploaded." },
      { status: 415, headers: noStore },
    );

  const key = `${folder}/${randomUUID()}.${kind.ext}`;
  try {
    await uploadFile(BUCKETS.media, key, bytes);
  } catch (error) {
    console.error("upload failed", error);
    return Response.json(
      { error: "The upload failed. Please try again." },
      { status: 502, headers: noStore },
    );
  }
  return Response.json({ key, url: mediaUrl(key) }, { headers: noStore });
}
