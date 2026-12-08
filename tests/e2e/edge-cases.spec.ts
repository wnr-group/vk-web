import { createHmac } from "node:crypto";
import {
  adminLogin,
  createEmployee,
  DESKTOP,
  expect,
  firstEmployeeLogin,
  open,
  randomMobile,
  staffLogin,
  test,
} from "./helpers";

test.describe.configure({ timeout: 180_000 });

const SIMULATOR_SECRET = process.env.PAYMENTS_SIMULATOR_SECRET ?? "local-simulator-secret";
const ADMIN_APIS = [
  "/api/admin/orders/export",
  "/api/admin/works/export",
  "/api/admin/quotes/export",
  "/api/admin/enquiries/export",
  "/api/admin/buyers/export",
  "/api/admin/newsletter/export",
];

test("strangers can't open private files, invoices, quotes or tracking pages", async ({
  actor,
}) => {
  const visitor = await actor();
  expect((await visitor.request.get("/api/files/doesnotexist000000000000")).status()).toBe(404);
  await open(visitor, "/t/not-a-real-token-123456789012345");
  await expect(
    visitor.getByRole("heading", { name: "This link is no longer active" }),
  ).toBeVisible();
  await open(visitor, "/orders/VK-OR-0001/invoice?t=wrong-token-123456789012345");
  await expect(visitor.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
  await open(visitor, "/quotes/QR-0001/print");
  await expect(visitor.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
  await open(visitor, "/checkout/confirmed?o=not-a-real-token-123456789012345");
  await expect(visitor.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
});

test("admin APIs reject visitors and employees", async ({ actor }) => {
  const visitor = await actor();
  for (const path of ADMIN_APIS) expect((await visitor.request.get(path)).status(), path).toBe(401);
  expect(
    (
      await visitor.request.post("/api/admin/uploads/video", {
        data: { type: "video/mp4", size: 1 },
      })
    ).status(),
  ).toBe(401);
  expect((await visitor.request.post("/api/admin/uploads", { multipart: {} })).status()).toBe(401);

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  const mobile = randomMobile();
  const temp = await createEmployee(admin, `E2E Edge ${mobile.slice(-4)}`, mobile);
  const employee = await actor(DESKTOP);
  await firstEmployeeLogin(employee, mobile, temp, "edge-pass-1234");
  for (const path of ADMIN_APIS)
    expect((await employee.request.get(path)).status(), path).toBe(401);
  await open(employee, "/admin/orders");
  await expect(employee).toHaveURL(/\/work/);
});

test("tampered or oversized carts never reach payment", async ({ actor }) => {
  const shopper = await actor(DESKTOP);
  await open(shopper, "/custom-made/furnished/carved-side-table");
  const stockText = (await shopper.getByText(/^In stock: \d+$/).textContent())!;
  const stock = Number(stockText.replace(/\D/g, ""));
  await shopper.getByRole("button", { name: "Add to cart" }).click();
  await expect(shopper.getByText("Added 1 to your cart")).toBeVisible();
  const cart = JSON.parse((await shopper.evaluate(() => localStorage.getItem("vk_cart_v1")))!) as {
    productId: string;
  }[];
  const productId = cart[0]!.productId;

  await shopper.evaluate(
    ([id, qty]) =>
      localStorage.setItem(
        "vk_cart_v1",
        JSON.stringify([{ productId: id, channel: "FURNISHED", polish: false, qty }]),
      ),
    [productId, Math.min(20, stock + 1)] as const,
  );
  await open(shopper, "/cart");
  await expect(
    shopper.getByRole("alert").filter({ hasText: /Only \d+ left|Sold out/ }),
  ).toBeVisible();
  await expect(shopper.getByRole("button", { name: "Proceed to checkout" })).toBeDisabled();

  await shopper.evaluate(() =>
    localStorage.setItem(
      "vk_cart_v1",
      JSON.stringify([{ productId: "x", channel: "FURNISHED", polish: false, qty: 999 }]),
    ),
  );
  await open(shopper, "/cart");
  await expect(shopper.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();

  await shopper.evaluate(() =>
    localStorage.setItem(
      "vk_cart_v1",
      JSON.stringify([
        { productId: "clxxxxxxxxxxxxxxxxxxxxxxx", channel: "FURNISHED", polish: false, qty: 1 },
      ]),
    ),
  );
  await open(shopper, "/checkout");
  await expect(shopper.getByRole("button", { name: /^Pay ₹/ })).toBeDisabled();
});

test("webhooks: unknown orders are ignored, bad bodies and signatures rejected", async ({
  actor,
}) => {
  const client = await actor();
  const sign = (body: string) => createHmac("sha256", SIMULATOR_SECRET).update(body).digest("hex");
  const unknown = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_x", order_id: "order_does_not_exist", amount: 100, currency: "INR", status: "captured" } } },
  });
  const res = await client.request.post("/api/webhooks/razorpay", {
    data: unknown,
    headers: { "content-type": "application/json", "x-razorpay-signature": sign(unknown) },
  });
  expect(res.status()).toBe(200);
  expect(await res.json()).toMatchObject({ ok: true, known: false });
  const broken = "{not json";
  expect(
    (
      await client.request.post("/api/webhooks/razorpay", {
        data: Buffer.from(broken),
        headers: { "content-type": "application/json", "x-razorpay-signature": sign(broken) },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await client.request.post("/api/webhooks/razorpay", {
        data: unknown,
        headers: { "content-type": "application/json" },
      })
    ).status(),
  ).toBe(401);
});

test("wholesale: five wrong passwords lock the account; pending buyers can't open the portal", async ({
  actor,
}) => {
  const page = await actor(DESKTOP);
  for (let i = 0; i < 5; i++) {
    await open(page, "/wholesale/login");
    await page.locator("#ws-u").fill("applicant@lakshmiwoodcurving.local");
    await page.locator("#ws-pw").fill(`wrong-password-${i}`);
    await page.getByRole("button", { name: "Log in to wholesale" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  }
  await expect(
    page.getByText("Too many failed attempts. This account is locked for 15 minutes."),
  ).toBeVisible();

  const applicant = await actor(DESKTOP);
  const suffix = randomMobile().slice(-5);
  await open(applicant, "/wholesale/register");
  await applicant.locator("#r-businessName").fill(`E2E Pending ${suffix}`);
  await applicant.locator("#r-cityState").fill("Salem, Tamil Nadu");
  await applicant.locator("#r-contactName").fill("Pending Person");
  await applicant.locator("#r-mobile").fill(randomMobile());
  await applicant.locator("#r-email").fill(`pending.${suffix}@example.com`);
  await applicant.locator("#r-password").fill("pending-pass-1");
  await applicant.getByRole("button", { name: "Submit application" }).click();
  await expect(applicant).toHaveURL(/\/wholesale\/pending$/);
  for (const path of ["/wholesale", "/wholesale/quote", "/wholesale/quotes"]) {
    await open(applicant, path);
    await expect(applicant).toHaveURL(/\/wholesale\/pending$/);
  }
  await open(applicant, "/wholesale/register");
  await applicant.locator("#r-businessName").fill(`E2E Duplicate ${suffix}`);
  await applicant.locator("#r-cityState").fill("Salem, Tamil Nadu");
  await applicant.locator("#r-contactName").fill("Duplicate Person");
  await applicant.locator("#r-mobile").fill(randomMobile());
  await applicant.locator("#r-email").fill(`pending.${suffix}@example.com`);
  await applicant.locator("#r-password").fill("pending-pass-1");
  await applicant.getByRole("button", { name: "Submit application" }).click();
  await expect(applicant.getByText(/already exists/).first()).toBeVisible();
});

test("security headers are sent and login length follows the checkbox", async ({ actor }) => {
  const visitor = await actor();
  const res = await visitor.request.get("/");
  const headers = res.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-powered-by"]).toBeUndefined();

  const short = await actor(DESKTOP);
  await open(short, "/staff/login");
  await short.locator("#sl-r").uncheck();
  await short.locator("#sl-u").fill("admin@lakshmiwoodcurving.local");
  await short.locator("#sl-p").fill("admin-local-2026");
  await short.getByRole("button", { name: "Log in" }).click();
  await expect(short).toHaveURL(/\/admin/);
  const shortCookie = (await short.context().cookies()).find((c) => c.name === "vk_staff")!;
  const shortMinutes = (shortCookie.expires * 1000 - Date.now()) / 60_000;
  expect(shortMinutes).toBeGreaterThan(15);
  expect(shortMinutes).toBeLessThanOrEqual(21);

  const long = await actor(DESKTOP);
  await staffLogin(long, "admin@lakshmiwoodcurving.local", "admin-local-2026");
  await expect(long).toHaveURL(/\/admin/);
  const longCookie = (await long.context().cookies()).find((c) => c.name === "vk_staff")!;
  const longDays = (longCookie.expires * 1000 - Date.now()) / 86_400_000;
  expect(longDays).toBeGreaterThan(6.9);
  expect(longDays).toBeLessThanOrEqual(7.01);
});

test("VK cancelling an unpaid checkout releases the stock and the customer can no longer pay", async ({
  actor,
}) => {
  const product = "/custom-made/furnished/scroll-wall-bracket-pair";
  const shopper = await actor(DESKTOP);
  await open(shopper, product);
  const before = Number(
    (await shopper.getByText(/^In stock: \d+$/).textContent())!.replace(/\D/g, ""),
  );
  await shopper.getByRole("button", { name: "Add to cart" }).click();
  await open(shopper, "/checkout");
  await shopper.locator("#ck-name").fill("Cancel Tester");
  await shopper.locator("#ck-phone").fill(randomMobile());
  await shopper.locator("#ck-email").fill(`cancel.${randomMobile().slice(-5)}@example.com`);
  await shopper.locator("#ck-address").fill("5, Temple Street, Mylapore");
  await shopper.locator("#ck-city").fill("Chennai");
  await shopper.locator("#ck-pin").fill("600004");
  await shopper.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(shopper).toHaveURL(/\/checkout\/pay\//);
  const orderNo = (await shopper.getByText(/^Order VK-OR-\d{4}$/).textContent())!.replace(
    "Order ",
    "",
  );

  const amountLabel = await shopper.getByRole("heading", { name: /^₹/ }).textContent();
  const amount = Math.round(Number(amountLabel!.replace(/[^0-9.]/g, "")) * 100);
  const probe = await actor(DESKTOP);
  await open(probe, product);
  await expect(probe.getByText(`In stock: ${before - 1}`)).toBeVisible();

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, `/admin/orders/${orderNo}`);
  await admin.getByRole("button", { name: "Cancel order" }).click();
  await admin.locator("#cx-reason").fill("Customer called to cancel before paying.");
  await admin.getByRole("button", { name: /Cancel this order/ }).click();
  await expect(
    admin.getByText("Cancelled by VK: Customer called to cancel before paying."),
  ).toBeVisible();

  await open(probe, product);
  await expect(probe.getByText(`In stock: ${before}`)).toBeVisible();
  await shopper.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(shopper).toHaveURL(/\/checkout\?failed=1$/);

  // A late capture after staff cancellation has no remaining stock reservation.
  const gatewayOrder = await admin.locator("dt", { hasText: "Gateway order" }).locator("xpath=following-sibling::dd[1]").innerText();
  const body = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: {
      id: `sim_late_${orderNo}`, order_id: gatewayOrder, amount, currency: "INR", status: "captured",
    } } },
  });
  const late = await shopper.request.post("/api/webhooks/razorpay", {
    data: body,
    headers: { "content-type": "application/json", "x-razorpay-signature": createHmac("sha256", SIMULATOR_SECRET).update(body).digest("hex") },
  });
  expect(await late.json()).toMatchObject({ ok: true, known: true, alreadyPaid: false });
  await open(admin, `/admin/orders/${orderNo}`);
  await admin.getByRole("button", { name: "Mark refunded" }).click();
  await admin.getByLabel("Refund note").fill("Late capture refunded at the gateway.");
  await admin.getByRole("button", { name: "Confirm refund" }).click();
  await expect(admin.getByText("Refunded", { exact: true }).first()).toBeVisible();
  await open(probe, product);
  await expect(probe.getByText(`In stock: ${before}`)).toBeVisible();
});

test("wholesale draft prices stay hidden and Quoted needs a sent quote", async ({ actor }) => {
  const buyer = await actor(DESKTOP);
  await open(buyer, "/wholesale/login");
  await buyer.locator("#ws-u").fill("buyer@lakshmiwoodcurving.local");
  await buyer.locator("#ws-pw").fill("buyer-local-2026");
  await buyer.getByRole("button", { name: "Log in to wholesale" }).click();
  await expect(buyer).toHaveURL(/\/wholesale$/);
  await buyer.getByRole("button", { name: "Add to quote list" }).first().click();
  await expect(buyer.getByRole("link", { name: /Quote list \([1-9]\d*\)/ })).toBeVisible();
  await open(buyer, "/wholesale/quote");
  await buyer.getByRole("button", { name: "Send Get Quote request" }).click();
  await expect(buyer).toHaveURL(/\/wholesale\/quote\/sent\?no=QR-\d{4}$/);
  const quoteNo = new URL(buyer.url()).searchParams.get("no")!;

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, `/admin/quotes/${quoteNo}`);
  const prices = admin.getByLabel(/^Unit price for /);
  for (let i = 0; i < (await prices.count()); i++) await prices.nth(i).fill("1234.50");
  await admin.getByRole("button", { name: "Save draft" }).click();
  await expect(admin.getByText(/Draft saved/)).toBeVisible();
  await admin.getByRole("button", { name: "Mark quoted", exact: true }).click();
  await expect(
    admin.getByText("Send the quote with prices first, then mark it Quoted or Won."),
  ).toBeVisible();

  await open(buyer, `/wholesale/quotes?no=${quoteNo}`);
  await expect(buyer.getByText("VK is preparing your prices.", { exact: false })).toBeVisible();
  await expect(buyer.getByText("₹1,234.50")).toHaveCount(0);
  expect((await buyer.request.get(`/quotes/${quoteNo}/print`)).status()).toBe(200);
  await open(buyer, `/quotes/${quoteNo}/print`);
  await expect(buyer.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
});
