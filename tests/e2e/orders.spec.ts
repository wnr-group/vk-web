import type { Page } from "@playwright/test";
import { adminLogin, DESKTOP, expect, mailTo, open, randomMobile, test } from "./helpers";

test.describe.configure({ timeout: 180_000 });

const FILES = [
  new URL("./fixtures/photo-1.jpg", import.meta.url).pathname,
  new URL("./fixtures/drawing.pdf", import.meta.url).pathname,
];

function pathOf(url: string) {
  return new URL(url).pathname;
}

function statusCard(page: Page) {
  return page.getByRole("region", { name: "Current status" });
}

test("free order on a phone → tracking link → VK manages it → customer follows it @mobile", async ({
  page,
  actor,
}) => {
  const phone = randomMobile();
  const email = `fo-${Date.now()}@example.test`;

  await open(page, "/custom-made/free-order");
  await expect(page.getByText("Step 1 of 4 · Your idea")).toBeVisible();
  await page.locator("label", { hasText: "Pooja mandir" }).click();
  await page
    .getByLabel("Describe your idea")
    .fill("Carved pooja mandir with lotus and bell motifs, two doors.");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Step 2 of 4 · Size & material")).toBeVisible();
  await page.getByLabel("Width").fill("36");
  await page.getByLabel("Height").fill("60");
  await page.getByLabel("Wood preference").selectOption("Teak");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Step 3 of 4 · Drawings")).toBeVisible();
  await page.locator("#fo-file-mobile").setInputFiles(FILES);
  await expect(page.getByText(/· uploaded/)).toHaveCount(2);
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Step 4 of 4 · Your details")).toBeVisible();
  await page.getByLabel("Full name").fill("E2E Lakshmi");
  await page.getByLabel("Phone / WhatsApp").fill(phone);
  await page.locator("#fo-email").fill(email);
  await page.getByLabel("Delivery city & PIN").fill("Chennai 600113");
  await expect(page.getByText(/Pooja mandir · 36 × 60 in · Teak/)).toBeVisible();
  await page.getByRole("button", { name: "Send order request", exact: true }).click();

  await expect(page).toHaveURL(/\/custom-made\/free-order\/submitted\?o=/);
  await expect(
    page.getByRole("heading", { name: /Thank you, E2E — your order request is in/ }),
  ).toBeVisible();
  const orderNo = (await page
    .getByText(/VK-FO-\d{4}/)
    .first()
    .textContent())!.match(/VK-FO-\d{4}/)![0];
  const link = pathOf(await page.locator("#tracking-link").inputValue());
  await expect(page.getByText(/photo-1\.jpg/)).toBeVisible();
  await expect(page.getByText(/drawing\.pdf/)).toBeVisible();
  expect(await mailTo(email, orderNo)).not.toBeNull();
  expect(await mailTo("vk-admin@lakshmiwoodcurving.local", orderNo)).not.toBeNull();

  await open(page, link);
  await expect(statusCard(page)).toContainText("Received");
  await expect(page.getByText(`Order ${orderNo} · Free Order`)).toBeVisible();

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, `/admin/orders?q=${orderNo}`);
  const tabs = admin.getByRole("navigation", { name: "Order status" });
  await expect(tabs.getByRole("link", { name: "All 1", exact: true })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Received 1", exact: true })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Confirmed 0", exact: true })).toBeVisible();
  await admin.getByRole("link", { name: orderNo }).click();
  await expect(admin.getByRole("heading", { name: new RegExp(orderNo) })).toBeVisible();
  await expect(admin.getByText("photo-1.jpg")).toBeVisible();
  await expect(admin.getByText("drawing.pdf")).toBeVisible();

  await admin.getByLabel("Quoted price (₹)").fill("1,85,000");
  await admin.getByLabel("Advance received (₹)").fill("90,000");
  await expect(admin.getByText("Balance due ₹95,000")).toBeVisible();
  await admin.getByRole("button", { name: "Save price & date" }).click();
  await expect(admin.getByText("✓ Saved.")).toBeVisible();

  await admin.getByLabel("Add a note").fill("Carving of both doors has started.");
  await admin.getByRole("button", { name: "Save note" }).click();
  await expect(admin.getByText("✓ Note saved.")).toBeVisible();
  await admin.getByLabel("Add a note").fill("Advance paid by UPI.");
  await admin.getByLabel("Show to customer on tracking link").uncheck();
  await admin.getByRole("button", { name: "Save note" }).click();
  await expect(admin.getByText("Advance paid by UPI.")).toBeVisible();

  const stepper = admin.getByRole("group", { name: "Move order to" });
  await stepper.getByRole("button", { name: "Confirmed" }).click();
  await expect(admin.getByText(/Status updated/)).toBeVisible();
  await expect(stepper.getByRole("button", { name: "Confirmed" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await stepper.getByRole("button", { name: "In Production" }).click();
  await expect(stepper.getByRole("button", { name: "In Production" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await open(page, link);
  await expect(statusCard(page)).toContainText("In Production");
  await expect(page.getByText("Carving of both doors has started.")).toBeVisible();
  await expect(page.getByText("Advance paid by UPI.")).toHaveCount(0);
  await expect(page.getByText("₹95,000")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Confirmed" })).not.toContainText(
    "Pending",
  );
  expect(await mailTo(email, "In Production")).not.toBeNull();

  admin.once("dialog", (d) => void d.accept());
  await admin.getByRole("button", { name: "Regenerate link (old one stops working)" }).click();
  await expect(admin.getByText("New link created")).toBeVisible();
  await open(page, link);
  await expect(page.getByRole("heading", { name: "This link is no longer active" })).toBeVisible();
  await expect(page.getByText(orderNo)).toHaveCount(0);

  await open(page, "/track");
  await page.getByLabel("Order number").fill(orderNo.toLowerCase());
  await page.getByLabel("Phone number").fill(phone);
  await page.getByRole("button", { name: "Re-send my tracking link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email and WhatsApp" })).toBeVisible();
  expect(await mailTo(email, `Your private tracking link for ${orderNo}`)).not.toBeNull();

  await page.getByRole("button", { name: "Try a different order" }).click();
  await page.getByLabel("Order number").fill(orderNo);
  await page.getByLabel("Phone number").fill(randomMobile());
  await page.getByRole("button", { name: "Re-send my tracking link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email and WhatsApp" })).toBeVisible();
});

test("an enquiry becomes an order, a repeat customer is found by phone, and orders can be cancelled and reopened", async ({
  actor,
}) => {
  const phone = randomMobile();
  const visitor = await actor();
  await open(visitor, "/contact");
  await visitor.getByLabel("Full name").fill("Enquiry Buyer");
  await visitor.getByLabel("Phone / WhatsApp").fill(phone);
  await visitor.getByLabel("City").fill("Salem");
  await visitor.getByLabel("Message").fill("Teak name board, 30 x 10 inch, Tamil and English.");
  await visitor.getByRole("button", { name: "Send enquiry" }).click();
  const ref = (await visitor.getByRole("status").textContent())!.match(/ENQ-\d{4}/)![0];

  const admin = await actor();
  await adminLogin(admin);
  await open(admin, `/admin/enquiries/${ref}`);
  await admin.getByRole("link", { name: "Create order from this enquiry" }).click();
  await expect(admin).toHaveURL(new RegExp(`/admin/orders/new\\?enquiry=${ref}`));
  await expect(admin.getByText(`From enquiry ${ref}`).first()).toBeVisible();
  await expect(admin.locator("#no-name")).toHaveValue("Enquiry Buyer");
  await expect(admin.getByLabel("What to make")).toHaveValue(/Teak name board/);
  await admin.getByLabel("Quoted price (₹)").fill("6,500");
  await admin.getByRole("button", { name: "Create order" }).click();
  await expect(admin).toHaveURL(/\/admin\/orders\/VK-FO-\d{4}\?share=1/);
  await expect(
    admin.getByText("Order saved. Send the private link to the customer now:"),
  ).toBeVisible();
  const firstOrder = admin.url().match(/VK-FO-\d{4}/)![0];

  await open(admin, `/admin/enquiries/${ref}`);
  await expect(admin.getByText(`This enquiry became order ${firstOrder}.`)).toBeVisible();

  await open(admin, "/admin/orders/new");
  await admin.getByLabel("Phone / WhatsApp").fill(phone);
  await admin.getByLabel("Phone / WhatsApp").press("Tab");
  await expect(admin.getByText("Existing customer — 1 earlier order")).toBeVisible();
  await expect(admin.locator("#no-name")).toHaveValue("Enquiry Buyer");
  await admin.locator("label", { hasText: "Ready piece from catalogue" }).click();
  await admin.getByLabel("Product").selectOption({ index: 1 });
  await admin.getByLabel("Order came by").selectOption("WORKSHOP");
  await admin.getByRole("button", { name: "Create order" }).click();
  await expect(admin).toHaveURL(/\/admin\/orders\/VK-OR-\d{4}/);
  await expect(admin.getByText(/from workshop by VK Admin/).first()).toBeVisible();

  await admin.getByRole("button", { name: "Cancel order" }).click();
  await admin.getByLabel("Why is this order cancelled?").fill("Customer changed plans");
  await admin.getByRole("button", { name: "Cancel this order" }).click();
  await expect(admin.getByRole("button", { name: "Reopen order" })).toBeVisible();
  await expect(admin.getByText(/Customer changed plans/).first()).toBeVisible();
  await admin.getByRole("button", { name: "Reopen order" }).click();
  const stepper = admin.getByRole("group", { name: "Move order to" });
  await expect(stepper.getByRole("button", { name: "Confirmed" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("free order form explains what is missing", async ({ actor }) => {
  const page = await actor();
  await open(page, "/custom-made/free-order");
  await page.getByRole("button", { name: "Send my order request" }).click();
  await expect(
    page.getByText("Describe your idea in a few words (at least 10 characters)"),
  ).toBeVisible();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await expect(page.getByText("Enter your mobile number")).toBeVisible();
  await expect(page.getByText("Enter your delivery city and PIN")).toBeVisible();
});

test("every order tab count matches the orders listed", async ({ actor }) => {
  const admin = await actor();
  await adminLogin(admin);
  await open(admin, "/admin/orders");
  const tabs = admin.getByRole("navigation", { name: "Order status" }).getByRole("link");
  const labels = await tabs.allTextContents();
  expect(labels.length).toBe(8);
  for (const label of labels) {
    const count = Number(label.match(/(\d+)\s*$/)![1]);
    await admin
      .getByRole("navigation", { name: "Order status" })
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(admin.getByText(new RegExp(`Showing \\d+ of ${count} orders?$`))).toBeVisible();
  }
});
