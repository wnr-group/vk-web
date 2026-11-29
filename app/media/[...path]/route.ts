import { BUCKETS, contentTypeFor, fetchPublicFile } from "@/lib/storage";

export async function GET(_request: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path } = await ctx.params;
  const key = path.map(decodeURIComponent).join("/");
  const type = contentTypeFor(key);
  if (!type) return new Response("Not found", { status: 404 });

  const file = await fetchPublicFile(BUCKETS.media, key);
  if (!file?.body) return new Response("Not found", { status: 404 });

  return new Response(file.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      ...(file.headers.get("content-length")
        ? { "Content-Length": file.headers.get("content-length")! }
        : {}),
    },
  });
}
