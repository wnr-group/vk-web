import { createHmac } from "node:crypto";
import type { Page } from "@playwright/test";
import { adminLogin, DESKTOP, expect, mailTo, open, randomMobile, test } from "./helpers";

test.describe.configure({ timeout: 240_000 });

const FURNISHED = "/custom-made/furnished/floral-wall-panel-lotus-vine";
const SEMI = "/custom-made/semi-furnished/floral-pooja-door-panel";
const SIMULATOR_SECRET = process.env.PAYMENTS_SIMULATOR_SECRET ?? "local-simulator-secret";

async function stockOf(page: Page) {
  await open(page, FURNISHED);
  const chip = page.getByText(/^In stock: \d+$|^Sold out$/);
  await expect(chip).toBeVisible();
  const text = (await chip.textContent())!;
  return text === "Sold out" ? 0 : Number(text.replace(/\D/g, ""));
}

async function payButton(page: Page) {
  return page.getByRole("button", { name: /^Pay ₹/ });
}

test("customer buys Furnished + Semi-Furnished online: fail, retry, pay, invoice, stock once, admin refund", async ({
  actor,
}) => {
  const suffix = randomMobile().slice(-4);
  const email = `arun.${suffix}@example.com`;
  const customer = await actor(DESKTOP);

  const before = await stockOf(customer);
  expect(before).toBeGreaterThanOrEqual(1);
  await customer.getByRole("button", { name: "Add to cart" }).click();
  await expect(customer.getByRole("status").getByText("Added 1 to your cart")).toBeVisible();

  await open(customer, SEMI);
  await customer.getByRole("button", { name: "Add to cart" }).click();
  await expect(
    customer.getByText("Please choose Yes or No for polishing before adding to cart."),
  ).toBeVisible();
  await customer.getByText("Yes — VK polishes it").click();
  await expect(customer.getByText("Showing: polished finish")).toBeVisible();
  await customer.getByRole("button", { name: "Add to cart" }).click();
  await expect(customer.getByText("Added — with polishing")).toBeVisible();

  await open(customer, "/cart");
  await expect(customer.getByRole("heading", { name: /Your cart \(2 items\)/ })).toBeVisible();
  await expect(customer.getByText("Items (2)")).toBeVisible();
  await expect(customer.getByText(/Yes \(\+ ₹6,500 each\)/)).toBeVisible();
  await customer.getByRole("link", { name: "Proceed to checkout" }).click();
  await expect(customer).toHaveURL(/\/checkout$/);

  await customer.locator("#ck-name").fill(`Arun Prakash ${suffix}`);
  await customer.locator("#ck-phone").fill(randomMobile());
  await customer.locator("#ck-email").fill(email);
  await customer.locator("#ck-address").fill("12, 3rd Cross Street, Gandhi Nagar");
  await customer.locator("#ck-city").fill("Chennai");
  await customer.locator("#ck-pin").fill("600020");
  await (await payButton(customer)).click();

  await expect(customer).toHaveURL(/\/checkout\/pay\/[\w-]+$/);
  await expect(customer.getByText("Test payment — no real money")).toBeVisible();
  await customer.getByRole("button", { name: "Fail payment" }).click();
  await expect(customer).toHaveURL(/\/checkout\?failed=1$/);
  await expect(customer.getByText("Payment didn’t go through.")).toBeVisible();
  await expect(customer.locator("#ck-city")).toHaveValue("Chennai");

  const probe = await actor(DESKTOP);
  expect(await stockOf(probe)).toBe(before);

  await open(customer, "/checkout?failed=1");
  await (await payButton(customer)).click();
  await expect(customer).toHaveURL(/\/checkout\/pay\//);
  const amountLabel = await customer.getByRole("heading", { name: /^₹/ }).textContent();
  const amount = Math.round(Number(amountLabel!.replace(/[^0-9.]/g, "")) * 100);
  await customer.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(customer).toHaveURL(/\/checkout\/confirmed\?o=/);
  await expect(
    customer.getByRole("heading", { name: "Payment received — thank you, Arun!" }),
  ).toBeVisible();
  const orderNo = (await customer
    .getByText(/^VK-OR-\d{4}$/)
    .first()
    .textContent())!;
  await expect(customer.getByText("Payment: Paid · UPI")).toBeVisible();
  const paymentId = (await customer
    .locator("dt", { hasText: "Payment ID" })
    .locator("xpath=following-sibling::dd[1]")
    .textContent())!.trim();
  await expect(customer.getByRole("link", { name: "Cart", exact: true }).first()).toBeVisible();

  const invoiceHref = await customer
    .getByRole("link", { name: "Download invoice (PDF)" })
    .getAttribute("href");
  await open(customer, invoiceHref!);
  await expect(customer.getByRole("heading", { name: "Tax invoice" })).toBeVisible();
  await expect(customer.getByText("CGST", { exact: true }).first()).toBeVisible();
  await expect(customer.getByText(orderNo).first()).toBeVisible();

  expect(await mailTo(email, `order ${orderNo} is confirmed`)).not.toBeNull();
  expect(await stockOf(probe)).toBe(before - 1);

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, `/admin/orders/${orderNo}`);
  await expect(admin.getByRole("heading", { name: "Items bought online" })).toBeVisible();
  await expect(admin.getByText(paymentId, { exact: true })).toBeVisible();
  const providerOrderId = (await admin
    .locator("dt", { hasText: "Gateway order" })
    .locator("xpath=following-sibling::dd[1]")
    .textContent())!.trim();

  const body = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: paymentId, order_id: providerOrderId, method: "upi", amount, currency: "INR", status: "captured" } } },
  });
  const replay = await customer.request.post("/api/webhooks/razorpay", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-razorpay-signature": createHmac("sha256", SIMULATOR_SECRET).update(body).digest("hex"),
    },
  });
  expect(replay.status()).toBe(200);
  expect(await replay.json()).toMatchObject({ ok: true, known: true, alreadyPaid: true });
  const forged = await customer.request.post("/api/webhooks/razorpay", {
    data: body,
    headers: { "content-type": "application/json", "x-razorpay-signature": "bad" },
  });
  expect(forged.status()).toBe(401);
  expect(await stockOf(probe)).toBe(before - 1);

  await admin.getByRole("button", { name: "Mark refunded" }).click();
  await admin.getByLabel("Refund note").fill("Refunded via Razorpay dashboard on request.");
  await admin.getByRole("button", { name: "Confirm refund" }).click();
  await expect(
    admin.getByText("Refunded via Razorpay dashboard on request.", { exact: true }),
  ).toBeVisible();
  await expect(admin.getByText("Refunded", { exact: true }).first()).toBeVisible();
  await expect(admin.getByRole("button", { name: "Mark refunded" })).toHaveCount(0);
});

test("admin edits the Terms page and the public page shows it", async ({ actor }) => {
  const clause = `E2E clause ${randomMobile().slice(-6)}.`;
  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, "/admin/pages");
  await admin
    .getByRole("row", { name: /Terms & conditions/ })
    .getByRole("link", { name: "Edit" })
    .click();
  const body = admin.getByLabel("Page text");
  await body.fill(`${await body.inputValue()}\n\n## E2E\n\n${clause}`);
  await admin.getByRole("button", { name: "Save page" }).click();
  await expect(admin.getByText("Saved. The page is live.")).toBeVisible();

  const visitor = await actor();
  await open(visitor, "/terms");
  await expect(visitor.getByRole("heading", { name: "Terms & conditions" })).toBeVisible();
  await expect(visitor.getByText(clause)).toBeVisible();
});

test("empty cart and checkout point back to the collection", async ({ actor }) => {
  const visitor = await actor(DESKTOP);
  await open(visitor, "/cart");
  await expect(visitor.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  await open(visitor, "/checkout");
  await expect(visitor.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
});
