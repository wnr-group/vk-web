import { randomUUID } from "node:crypto";
import { getCurrentStaff } from "@/lib/auth/staff";
import { MAX_VIDEO_BYTES } from "@/lib/files";
import { noStore } from "@/lib/http";
import { BUCKETS, createSignedUploadUrl } from "@/lib/storage";

export async function POST(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return Response.json({ error: "Please log in again." }, { status: 401, headers: noStore });
  const body = (await request.json().catch(() => null)) as {
    size?: unknown;
    type?: unknown;
  } | null;
  if (body?.type !== "video/mp4")
    return Response.json({ error: "Upload an MP4 video." }, { status: 415, headers: noStore });
  if (typeof body.size !== "number" || body.size > MAX_VIDEO_BYTES)
    return Response.json(
      { error: "That video is larger than 30 MB." },
      { status: 413, headers: noStore },
    );
  const key = `banners/${randomUUID()}.mp4`;
  try {
    const uploadUrl = await createSignedUploadUrl(BUCKETS.media, key);
    return Response.json({ key, uploadUrl }, { headers: noStore });
  } catch (error) {
    console.error("video sign failed", error);
    return Response.json(
      { error: "Upload is not available right now." },
      { status: 502, headers: noStore },
    );
  }
}
