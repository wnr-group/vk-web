import sharp from "sharp";

export async function fetchStorePhoto(src: string, width: number) {
  const url = new URL(src);
  url.searchParams.set("width", String(width));
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "image/webp" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      const image = sharp(bytes);
      if ((await image.metadata()).format === "webp") return bytes;
      return await image.autoOrient().webp().toBuffer();
    } catch (err) {
      if (attempt >= 3) throw new Error(`Could not import ${url}: ${(err as Error).message}`);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}
