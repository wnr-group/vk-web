import { adminLogin, DESKTOP, expect, open, randomMobile, test } from "./helpers";

test("dashboard numbers match the lists they open", async ({ actor }) => {
  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, "/admin");
  const glance = admin.getByRole("region", { name: "Today at a glance" });
  await expect(glance.getByRole("link")).toHaveCount(6);

  const buyersCard = glance.getByRole("link", { name: /Buyers awaiting approval/ });
  const pending = Number((await buyersCard.locator("span").nth(1).textContent())!);
  await buyersCard.click();
  await expect(admin).toHaveURL(/\/admin\/buyers$/);
  await expect(admin.getByRole("heading", { name: /Waiting for approval/ })).toContainText(
    String(pending),
  );

  await open(admin, "/admin");
  const receivedCard = glance.getByRole("link", { name: /New orders to confirm/ });
  const received = Number((await receivedCard.locator("span").nth(1).textContent())!);
  await receivedCard.click();
  await expect(admin).toHaveURL(/status=RECEIVED/);
  await expect(
    admin.getByRole("navigation", { name: "Order status" }).getByRole("link", {
      name: `Received ${received}`,
      exact: true,
    }),
  ).toBeVisible();

  await open(admin, "/admin");
  await expect(admin.getByRole("heading", { name: "Needs your attention" })).toBeVisible();
  await expect(admin.getByRole("heading", { name: "Team workload" })).toBeVisible();
  await expect(admin.getByRole("heading", { name: "Recent orders" })).toBeVisible();
});

test("email log lists sent emails with exact status counts and CSV exports download", async ({
  actor,
}) => {
  const visitor = await actor();
  await open(visitor, "/contact");
  await visitor.getByLabel("Full name").fill("Email Log Tester");
  await visitor.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await visitor.locator("#contact-email").fill("email.log@example.com");
  await visitor.getByLabel("Message").fill("Checking that emails are logged.");
  await visitor.getByText("Something else").click();
  await visitor.getByRole("button", { name: "Send enquiry" }).click();
  await expect(visitor.getByRole("status")).toContainText(/ENQ-\d{4}/);

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, "/admin/notifications?q=email.log%40example.com");
  await expect(admin.getByRole("heading", { name: "Email log" })).toBeVisible();
  const nav = admin.getByRole("navigation", { name: "Email status" });
  const sentLink = nav.getByRole("link", { name: /^Sent \d+$/ });
  const sent = Number((await sentLink.textContent())!.replace(/\D/g, ""));
  expect(sent).toBe(1);
  await sentLink.click();
  await expect(admin).toHaveURL(/status=SENT/);
  await expect(admin.locator("tbody tr")).toHaveCount(1);
  await expect(admin.locator("tbody tr").first()).toContainText("email.log@example.com");

  for (const path of [
    "/api/admin/orders/export",
    "/api/admin/works/export",
    "/api/admin/quotes/export",
    "/api/admin/enquiries/export",
    "/api/admin/buyers/export",
    "/api/admin/newsletter/export",
  ]) {
    const res = await admin.request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toContain("text/csv");
  }
  expect((await visitor.request.get("/api/admin/buyers/export")).status()).toBe(401);
});
