import { BUCKETS, contentTypeFor, fetchPublicFile } from "@/lib/storage";

export async function GET(request: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path } = await ctx.params;
  const key = path.map(decodeURIComponent).join("/");
  const type = contentTypeFor(key);
  if (!type) return new Response("Not found", { status: 404 });

  const range = request.headers.get("range");
  const file = await fetchPublicFile(
    BUCKETS.media,
    key,
    range && /^bytes=\d*-\d*$/.test(range) ? range : null,
  );
  if (!file?.body) return new Response("Not found", { status: 404 });

  const pass = (name: string) => file.headers.get(name);
  return new Response(file.body, {
    status: file.status === 206 ? 206 : 200,
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Accept-Ranges": "bytes",
      ...(pass("content-length") ? { "Content-Length": pass("content-length")! } : {}),
      ...(pass("content-range") ? { "Content-Range": pass("content-range")! } : {}),
    },
  });
}
