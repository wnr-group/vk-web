import type { Page } from "@playwright/test";
import { adminLogin, expect, open, test } from "./helpers";

test.describe.configure({ mode: "serial", timeout: 120_000 });

const PHOTOS = [
  new URL("./fixtures/photo-1.jpg", import.meta.url).pathname,
  new URL("./fixtures/photo-2.jpg", import.meta.url).pathname,
];

async function signedInAdmin(actor: () => Promise<Page>) {
  const admin = await actor();
  await adminLogin(admin);
  return admin;
}

test("admin creates a premium product with photos and it appears on the site", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const name = `E2E Teak Elephant ${Date.now().toString().slice(-6)}`;

  await open(admin, "/admin/products/new");
  await admin.getByLabel("Product name").fill(name);
  await admin.getByLabel("Category").selectOption({ label: "Deity carvings" });
  await admin.getByLabel("Short spec line").fill("Teak · 12 in");
  await admin.locator("#p-photos").setInputFiles(PHOTOS);
  await expect(admin.getByText("Main")).toBeVisible();
  await expect(admin.locator("li img")).toHaveCount(2);
  await admin.getByLabel("Teak").check();
  await admin.getByLabel("Premium").check();
  await admin.getByLabel("Feature first in lists").check();
  await admin.getByText("Custom-made › Furnished").click();
  await admin.getByLabel("Fixed price", { exact: true }).check();
  await admin.getByLabel("Price (₹, incl. GST)").fill("12,000");
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin).toHaveURL(/\/admin\/products\/[a-z0-9]+\?created=1/);

  const visitor = await actor();
  await open(visitor, `/products?q=${encodeURIComponent(name)}`);
  await visitor.getByRole("link", { name }).first().click();
  await expect(visitor.getByRole("heading", { name })).toBeVisible();
  await expect(visitor.getByText("₹12,000").first()).toBeVisible();
  await open(visitor, "/products/lord-ganesha-18in");
  await expect(visitor.getByRole("heading", { name: /Lord Ganesha/ })).toBeVisible();
  await open(visitor, "/products?category=deity-carvings&f=Teak");
  await expect(visitor.getByRole("link", { name }).first()).toBeVisible();
  await open(visitor, "/");
  await expect(
    visitor
      .locator("section", { has: visitor.getByRole("heading", { name: "Premium Collection" }) })
      .getByText(name),
  ).toBeVisible();

  await admin.locator('input[name="status"][value="HIDDEN"]:visible').check();
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await open(visitor, `/products?q=${encodeURIComponent(name)}`);
  await expect(visitor.getByText("No products match these filters")).toBeVisible();
  await expect(visitor.getByRole("link", { name })).toHaveCount(0);
});

test("product form explains what is missing", async ({ actor }) => {
  const admin = await signedInAdmin(actor);
  await open(admin, "/admin/products/new");
  await admin.getByText("Custom-made › Semi-Furnished").click();
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin.getByText("Enter the product name")).toBeVisible();
  await expect(admin.getByText("Choose a category")).toBeVisible();
  await expect(admin.getByText("Enter the base price")).toBeVisible();
});

test("ticker line edited in admin shows in the site header", async ({ actor }) => {
  const admin = await signedInAdmin(actor);
  const words = `Monsoon offer ${Date.now().toString().slice(-5)}`;
  await open(admin, "/admin/content?section=ticker");
  await admin.locator("#new-TICKER-hl").fill(words);
  await admin.locator("#new-TICKER-sub").fill("on carved doors");
  await admin.locator("#new-TICKER-href").fill("/products?category=doors");
  await admin.getByRole("button", { name: "Add", exact: true }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Added" })).toBeVisible();

  const visitor = await actor();
  await open(visitor, "/about");
  await expect(visitor.getByRole("link", { name: new RegExp(words) }).first()).toBeAttached();
});

test("contact phone changed in settings shows in the footer", async ({ actor }) => {
  const admin = await signedInAdmin(actor);
  await open(admin, "/admin/settings");
  await admin.getByLabel("Phone (calls)").fill("9123456780");
  await admin.getByRole("button", { name: "Save contact details" }).click();
  await expect(
    admin.getByRole("status").filter({ hasText: "Contact details saved" }),
  ).toBeVisible();

  const visitor = await actor();
  await open(visitor, "/contact");
  await expect(
    visitor.getByRole("contentinfo").getByRole("link", { name: "91234 56780" }),
  ).toBeVisible();

  await admin.getByLabel("Phone (calls)").fill("7806820032");
  await admin.getByRole("button", { name: "Save contact details" }).click();
  await expect(
    admin.getByRole("status").filter({ hasText: "Contact details saved" }),
  ).toBeVisible();
});

test("a second admin can be created and the last admin cannot be demoted", async ({ actor }) => {
  const admin = await signedInAdmin(actor);
  await open(admin, "/admin/settings");
  await admin.getByText("Create a new admin login").click();
  const mobile = `8${Date.now().toString().slice(-9)}`;
  await admin.getByLabel("Full name").fill("E2E Second Admin");
  await admin.getByLabel("Mobile (login)").fill(mobile);
  await admin.getByRole("button", { name: "Create admin" }).click();
  await expect(admin.getByText("Admin login ready for E2E Second Admin")).toBeVisible();

  await open(admin, "/admin/settings");
  const secondRow = admin.getByRole("row", { name: /E2E Second Admin/ }).first();
  await secondRow.getByRole("button", { name: "Make employee" }).click();
  await expect(secondRow.getByText("Employee", { exact: true })).toBeVisible();

  const meRow = admin.getByRole("row", { name: /\(you\)/ });
  await meRow.getByRole("button", { name: "Make employee" }).click();
  await expect(meRow.getByText("There must always be at least one active admin.")).toBeVisible();
});
