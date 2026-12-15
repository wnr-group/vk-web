import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { fetchStorePhoto } from "../../scripts/catalogue/fetch-store-photo";

afterEach(() => vi.unstubAllGlobals());

it("imports a JPEG response as WebP without retrying the URL", async () => {
  const jpeg = await sharp({
    create: { width: 30, height: 20, channels: 3, background: "red" },
  })
    .jpeg()
    .toBuffer();
  const fetch = vi.fn().mockResolvedValue(
    new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } }),
  );
  vi.stubGlobal("fetch", fetch);

  const result = await fetchStorePhoto("https://cdn.shopify.com/photo.webp?v=1", 1200);
  expect(await sharp(result).metadata()).toMatchObject({ format: "webp", width: 30, height: 20 });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0]![0].href).toBe("https://cdn.shopify.com/photo.webp?v=1&width=1200");
});

it("preserves existing WebP bytes even with an inaccurate response header", async () => {
  const webp = await sharp({
    create: { width: 30, height: 20, channels: 3, background: "red" },
  })
    .webp()
    .toBuffer();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(new Uint8Array(webp), { headers: { "Content-Type": "image/jpeg" } }),
    ),
  );
  expect(await fetchStorePhoto("https://cdn.shopify.com/photo.jpg", 240)).toEqual(webp);
});
