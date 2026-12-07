import { afterEach, expect, it, vi } from "vitest";
import { addToCart, clearPurchasedCart, rememberCheckout, removeLine } from "@/components/shop/cart-store";
import { priceCart, startCheckout } from "@/lib/services/shop";
import { cartSchema, lineKey, type CartLine } from "@/lib/shop";

const db = vi.hoisted(() => ({
  product: { findMany: vi.fn() },
  order: { findMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: db }));

const line = (productId: string): CartLine => ({
  productId, channel: "FURNISHED", qty: 1, polish: false,
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("keeps all saved lines when an addition exceeds the limit and allows quantity changes", () => {
  const lines = Array.from({ length: 30 }, (_, i) => line(String(i)));
  let saved = JSON.stringify(lines);
  vi.stubGlobal("window", { localStorage: {
    removeItem: () => {},
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value; },
  } });
  addToCart(line("extra"));
  expect(JSON.parse(saved)).toEqual(lines);
  addToCart(line("0"));
  expect(JSON.parse(saved)[0].qty).toBe(2);

  // An older client could already have written one line beyond the checkout limit.
  saved = JSON.stringify([...lines, line("extra")]);
  expect(cartSchema.safeParse(JSON.parse(saved)).success).toBe(false);
  removeLine(lineKey(line("extra")));
  expect(JSON.parse(saved)).toEqual(lines);
});

it("keeps an unavailable line removable and rejects a mixed cart before reserving stock", async () => {
  vi.stubEnv("RAZORPAY_KEY_ID", "test-id");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "test-secret");
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "test-webhook");
  db.order.findMany.mockResolvedValue([]);
  const available = {
    id: "available", name: "Panel", slug: "panel", summary: "", images: [], status: "PUBLISHED",
    inFurnished: true, furnishedPriceMode: "FIXED", furnishedPrice: 50000, stock: 3,
  };
  const hidden = { ...available, id: "hidden-category" };
  db.product.findMany.mockImplementation(({ where }) =>
    where.category?.isActive ? [available] : [available, hidden],
  );
  const lines = [line("available"), line("removed"), line("hidden-category")];
  const priced = await priceCart(lines);
  expect(priced.lines[1]).toMatchObject({ key: lineKey(lines[1]), problem: expect.any(String) });
  expect(priced.lines[2]).toMatchObject({ key: lineKey(lines[2]), problem: expect.any(String) });
  expect(priced.subtotal).toBe(50000);
  await expect(startCheckout(lines, {
    delivery: "PICKUP", method: "upi", terms: true, name: "Customer", phone: "9840012345",
    email: "test@example.com", city: null, state: null, pin: null, address: null, gstin: null,
  })).rejects.toThrow("Please update your cart");
  expect(db.$transaction).not.toHaveBeenCalled();
});

it("clears only the cart associated with the paid checkout", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("window", { localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  } });
  const first = { productId: "first", channel: "FURNISHED", polish: false, qty: 1 } as const;
  addToCart(first);
  rememberCheckout("A", JSON.stringify([first]));
  clearPurchasedCart("old receipt");
  expect(JSON.parse(storage.get("vk_cart_v1")!)).toEqual([first]);
  clearPurchasedCart("A");
  expect(JSON.parse(storage.get("vk_cart_v1")!)).toEqual([]);
  addToCart(first);
  clearPurchasedCart("A");
  expect(JSON.parse(storage.get("vk_cart_v1")!)).toEqual([first]);
  rememberCheckout("B", JSON.stringify([first]));
  addToCart(line("another"));
  clearPurchasedCart("B");
  expect(JSON.parse(storage.get("vk_cart_v1")!)).toHaveLength(2);
});
