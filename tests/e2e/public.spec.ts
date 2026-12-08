import { expect, mailTo, open, randomMobile, test } from "./helpers";

test("home page renders every database-driven section", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("heading", { name: "New Arrivals" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Premium Collection" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Frequently Asked Questions" })).toBeVisible();
  await expect(page.locator('img[src*="%2Fmedia%2F"]').first()).toBeVisible();
  const broken = await page.evaluate(
    () => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
  );
  expect(broken).toBe(0);
});

test("catalogue filters, sorts and searches through the URL", async ({ page }) => {
  await open(page, "/products");
  await page.getByLabel("12 mm").check();
  await expect(page).toHaveURL(/f=12\+mm/);
  await expect(page.getByText(/Showing\s+1\s+products/)).toBeVisible();
  await open(page, "/products?q=krishna");
  await expect(page.getByRole("link", { name: 'Krishna with Flute – Teak, 24"' })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Category" })
    .getByRole("link", { name: /Deity carvings/ })
    .click();
  await expect(page).toHaveURL(/category=deity-carvings/);
});

test("contact form saves an enquiry and emails VK and the sender", async ({ actor }) => {
  const page = await actor();
  const email = `e2e-${Date.now()}@example.test`;
  await open(page, "/contact?product=floral-pooja-door-panel");
  await expect(page.getByLabel("Product (optional)")).toHaveValue("Floral Pooja Door Panel");
  await page.getByLabel("Full name").fill("E2E Tester");
  await page.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await page.getByRole("main").getByLabel("Email").fill(email);
  await page.getByLabel("City").fill("Chennai");
  await page.getByLabel("Message").fill("Need this panel in 30 inch width, polished.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  const status = page.getByRole("status");
  await expect(status).toContainText(/Enquiry sent — ref\. ENQ-\d{4}/);
  const ref = (await status.textContent())!.match(/ENQ-\d{4}/)![0];
  expect(await mailTo(email, ref)).not.toBeNull();
  expect(await mailTo("vk-admin@lakshmiwoodcurving.local", ref)).not.toBeNull();
});

test("contact form shows field errors", async ({ actor }) => {
  const page = await actor();
  await open(page, "/contact");
  await page.getByLabel("Phone / WhatsApp").fill("12345");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await expect(page.getByText("Enter a 10-digit mobile number")).toBeVisible();
  await expect(page.getByLabel("Phone / WhatsApp")).toHaveValue("12345");
});

test("product page enquiry works inline", async ({ actor }) => {
  const page = await actor();
  await open(page, "/products/lord-ganesha-18in");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Inline Tester");
  await page.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("status")).toContainText(/ENQ-\d{4}/);
});

test("newsletter sign-up saves the email", async ({ actor }) => {
  const page = await actor();
  await open(page, "/about");
  await page
    .getByRole("contentinfo")
    .getByLabel("Email", { exact: true })
    .fill(`news-${Date.now()}@example.test`);
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByText("Thank you — you're on the list.")).toBeVisible();
});

test("SEO files are served", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain("/products/lord-ganesha-18in");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
});

test("mobile menu opens and shows the main links @mobile", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(
    page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Track Order" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("every catalogue count matches the products actually shown", async ({ page }) => {
  for (const url of [
    "/products",
    "/products?category=plywood",
    "/products?category=plywood&q=marine",
    "/products?category=plywood&f=12+mm",
    "/products?tag=premium",
    "/products?q=krishna",
    "/products?f=Teak",
  ]) {
    await open(page, url);
    const showingText = page.getByText(/^Showing\s+\d+/);
    await expect(showingText).toBeVisible();
    const showing = Number((await showingText.innerText()).match(/\d+/)![0]);
    const cards = await page.getByRole("link", { name: "Details" }).count();
    if (showing <= 12) expect(cards, `${url}: cards vs Showing`).toBe(showing);
    const active = page
      .getByRole("navigation", { name: "Category" })
      .locator('[aria-current="true"]');
    const pillCount = Number((await active.innerText()).match(/(\d+)\s*$/)![1]);
    expect(pillCount, `${url}: active pill vs Showing`).toBe(showing);
  }
});
