import { beforeEach, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { saveFurnishedAction, saveSemiAction } from "@/app/admin/(panel)/pricing/actions";

const db = vi.hoisted(() => ({ $transaction: vi.fn(), product: { update: vi.fn() } }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/services/admin-catalog", () => ({ revalidateCatalog: vi.fn() }));
vi.mock("@/lib/services/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/auth/staff", () => ({
  requireAdmin: async () => ({ id: "staff" }),
  NotAuthorisedError: class extends Error {},
}));

const version = "2026-12-01T00:00:00.000Z";

function pricingForm(fields: string[], original: string[]) {
  const form = new FormData();
  for (const id of ["one", "two"]) {
    form.append("id", id);
    form.set(`version:${id}`, version);
    form.set(`original:${id}`, JSON.stringify(original));
    fields.forEach((field, i) => form.set(`${field}:${id}`, original[i]));
  }
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
  db.product.update.mockResolvedValue({ slug: "panel" });
});

it("writes just the edited furnished row and checks its displayed version", async () => {
  const form = pricingForm(["mode", "price", "stock"], ["FIXED", "100", "2"]);
  form.set("price:two", "120");
  form.set("stockWas:two", "2");
  expect((await saveFurnishedAction({ status: "idle" }, form)).status).toBe("success");
  expect(db.product.update).toHaveBeenCalledOnce();
  expect(db.product.update.mock.calls[0][0]).toMatchObject({
    where: { id: "two", updatedAt: version }, data: { furnishedPrice: 12000 },
  });
  expect(db.product.update.mock.calls[0][0].data).not.toHaveProperty("stock");
});

it("reports a conflicting semi-furnished edit without saving unrelated rows", async () => {
  const form = pricingForm(["base", "polish", "days"], ["100", "5", "2"]);
  form.set("polish:two", "8");
  db.product.update.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("Changed", {
    code: "P2025", clientVersion: "test",
  }));
  expect(await saveSemiAction({ status: "idle" }, form)).toMatchObject({ status: "error" });
  expect(db.product.update).toHaveBeenCalledOnce();
  expect(db.product.update.mock.calls[0][0].where).toEqual({ id: "two", updatedAt: version });
});
