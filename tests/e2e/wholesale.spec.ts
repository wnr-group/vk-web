import type { Page } from "@playwright/test";
import {
  adminLogin,
  createEmployee,
  DESKTOP,
  expect,
  mailTo,
  open,
  randomMobile,
  test,
} from "./helpers";

test.describe.configure({ timeout: 240_000 });

const PDF = new URL("./fixtures/drawing.pdf", import.meta.url).pathname;

async function buyerLogin(page: Page, email: string, password: string) {
  await open(page, "/wholesale/login");
  await page.locator("#ws-u").fill(email);
  await page.locator("#ws-pw").fill(password);
  await page.getByRole("button", { name: "Log in to wholesale" }).click();
}

async function pendingCount(admin: Page) {
  const chip = admin.getByRole("heading", { name: /Waiting for approval/ }).locator("span");
  return Number(await chip.textContent());
}

test("trade buyer applies, is approved, sends a Get Quote, VK prices it and the won quote becomes a workshop order", async ({
  actor,
}) => {
  const suffix = randomMobile().slice(-5);
  const business = `E2E Timber ${suffix}`;
  const email = `trade.${suffix}@example.com`;
  const password = "trade-pass-2026";

  const buyer = await actor(DESKTOP);
  await open(buyer, "/wholesale/register");
  await buyer.locator("#r-businessName").fill(business);
  await buyer.locator("#r-businessType").selectOption("DEALER_RETAILER");
  await buyer.locator("#r-cityState").fill("Trichy, Tamil Nadu");
  const interests = buyer.getByRole("group", { name: "Interested in" });
  await interests.getByRole("button", { name: "Plywood", exact: true }).click();
  await expect(interests.getByRole("button", { name: "Plywood", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await buyer.locator("#r-contactName").fill("Arul Kumar");
  await buyer.locator("#r-mobile").fill(randomMobile());
  await buyer.locator("#r-email").fill(email);
  await buyer.locator("#r-password").fill(password);
  await buyer.getByRole("button", { name: "Submit application" }).click();
  await expect(buyer).toHaveURL(/\/wholesale\/pending$/);
  await expect(
    buyer.getByRole("heading", { name: "Thanks, Arul — your application is with VK" }),
  ).toBeVisible();
  await expect(buyer.getByText(email)).toBeVisible();
  expect(await mailTo(email, "We received your wholesale application")).not.toBeNull();

  const early = await actor(DESKTOP);
  await buyerLogin(early, email, password);
  await expect(early.getByText("Your account is waiting for VK’s approval.")).toBeVisible();

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, "/admin/buyers");
  const before = await pendingCount(admin);
  const card = admin.getByRole("article", { name: business });
  await expect(card).toContainText("Plywood");
  await card.getByRole("button", { name: "Approve" }).click();
  await expect(card).toHaveCount(0);
  expect(await pendingCount(admin)).toBe(before - 1);
  await expect(admin.getByRole("row", { name: new RegExp(business) })).toContainText("Approved");
  expect(await mailTo(email, "Your wholesale account is approved")).not.toBeNull();

  await buyerLogin(early, email, password);
  await expect(early).toHaveURL(/\/wholesale$/);
  await expect(early.getByText("Welcome back, Arul.")).toBeVisible();
  await expect(early.getByText(`Wholesale · ${business}`)).toBeVisible();
  const categories = early.getByRole("navigation", { name: "Categories" });
  await categories.getByRole("link", { name: /^Plywood/ }).click();
  await expect(early).toHaveURL(/category=plywood/);
  const plyCount = Number(
    (await categories
      .getByRole("link", { name: /^Plywood/ })
      .locator("span")
      .textContent())!,
  );
  await expect(early.getByRole("button", { name: "Add to quote list" })).toHaveCount(plyCount);
  expect(plyCount).toBeGreaterThanOrEqual(2);

  const rows = early.getByRole("button", { name: "Add to quote list" });
  const firstQty = early.getByLabel("Quantity").first();
  await firstQty.fill("1");
  await expect(early.getByText(/Below the minimum of/).first()).toBeVisible();
  await rows.first().click();
  await expect(early.getByRole("link", { name: "Quote list (1)" })).toBeVisible();
  await early.getByRole("button", { name: "Add to quote list" }).first().click();
  await expect(early.getByRole("link", { name: "Quote list (2)" })).toBeVisible();

  await early.reload();
  await expect(early.getByRole("link", { name: "Quote list (2)" })).toBeVisible();
  await early.getByRole("link", { name: "Review & send Get Quote →" }).click();
  await expect(early).toHaveURL(/\/wholesale\/quote$/);
  await expect(early.getByText(/Below MOQ of/)).toBeVisible();
  await early.locator("#wq-note").fill(`Villa project ${suffix} — two lots please.`);
  await early.locator("#wq-loc").fill("Trichy 620001");
  await early.locator("#wq-file").setInputFiles(PDF);
  await expect(early.getByText(/· uploaded/)).toBeVisible();
  await early.getByRole("button", { name: "Send Get Quote request" }).click();
  await expect(early).toHaveURL(/\/wholesale\/quote\/sent\?no=QR-\d{4}$/);
  const quoteNo = new URL(early.url()).searchParams.get("no")!;
  await expect(early.getByRole("heading", { name: `Quote request ${quoteNo} sent` })).toBeVisible();
  await expect(early.getByText("Awaiting quote")).toHaveCount(2);
  await expect(early.getByRole("link", { name: "Quote list (0)" })).toBeVisible();
  expect(await mailTo(email, `Quote request ${quoteNo} sent`)).not.toBeNull();

  await open(admin, "/admin/quotes");
  await expect(admin.getByRole("link", { name: /Wholesale quotes \d+ new/ })).toBeVisible();
  await admin
    .getByRole("row", { name: new RegExp(quoteNo) })
    .getByRole("link", { name: "Answer" })
    .click();
  await expect(admin).toHaveURL(new RegExp(`/admin/quotes/${quoteNo}$`));
  await expect(admin.getByText(`Villa project ${suffix} — two lots please.`)).toBeVisible();
  await expect(admin.getByRole("link", { name: /drawing\.pdf/ })).toBeVisible();
  const priceInputs = admin.getByLabel(/^Unit price for /);
  await expect(priceInputs).toHaveCount(2);
  await priceInputs.nth(0).fill("3050");
  await priceInputs.nth(1).fill("2400");
  await admin.locator("#qr-note").fill("Prices include GST and delivery to Trichy.");
  await admin.locator("#qr-valid").fill("2099-12-31");
  await admin.getByRole("button", { name: "Send quote & mark Quoted" }).click();
  await expect(admin.getByText(`Quote sent to ${email} and WhatsApp.`)).toBeVisible();
  expect(await mailTo(email, `Your prices for ${quoteNo} are ready`)).not.toBeNull();

  await open(early, `/wholesale/quotes?no=${quoteNo}`);
  await expect(early.getByText("Prices include GST and delivery to Trichy.")).toBeVisible();
  await expect(early.getByText(/Valid till 31 Dec 2099/)).toBeVisible();
  await expect(early.getByText("Quoted total")).toBeVisible();
  await expect(early.getByRole("link", { name: "Confirm on WhatsApp" })).toBeVisible();

  await open(admin, `/admin/quotes/${quoteNo}`);
  await admin.getByRole("button", { name: "Mark won" }).click();
  await expect(admin.getByRole("button", { name: "Mark won" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await admin.getByRole("button", { name: "Convert to order" }).click();
  await expect(admin).toHaveURL(/\/admin\/orders\/VK-WS-\d{4}#work$/);
  await expect(admin.getByRole("heading", { name: `Items from quote ${quoteNo}` })).toBeVisible();

  const employee = `E2E Wholesale ${suffix}`;
  const orderUrl = admin.url();
  await createEmployee(admin, employee, randomMobile());
  await open(admin, orderUrl);
  const form = admin.locator("form", { has: admin.getByRole("button", { name: "Allocate" }) });
  await form.getByLabel("New job").fill(`Cut plywood ${suffix}`);
  const select = form.getByLabel("Allocate to");
  await select.selectOption(
    (await select.locator("option", { hasText: employee }).getAttribute("value"))!,
  );
  await form.getByRole("button", { name: "Allocate" }).click();
  await expect(
    admin.getByRole("cell", { name: `Cut plywood ${suffix}`, exact: true }),
  ).toBeVisible();

  await open(admin, `/admin/buyers?q=${encodeURIComponent(email)}`);
  await admin.getByLabel(`Change status for ${business}`).selectOption("ON_HOLD");
  await expect(admin.getByRole("row", { name: new RegExp(business) })).toContainText("On hold");
  await open(early, "/wholesale");
  await expect(early).toHaveURL(/\/wholesale\/login/);
  await expect(early.getByText(/Your account is on hold/)).toBeVisible();
});

test("signed-out visitors are sent to the wholesale login and staff can't use buyer pages", async ({
  actor,
}) => {
  const visitor = await actor();
  await open(visitor, "/wholesale/quote");
  await expect(visitor).toHaveURL(/\/wholesale\/login$/);
  const admin = await actor();
  await adminLogin(admin);
  await open(admin, "/wholesale");
  await expect(admin).toHaveURL(/\/wholesale\/login$/);
});
