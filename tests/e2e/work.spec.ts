import type { Page } from "@playwright/test";
import {
  adminLogin,
  createEmployee,
  DESKTOP,
  expect,
  firstEmployeeLogin,
  mailTo,
  open,
  randomMobile,
  test,
} from "./helpers";

test.describe.configure({ timeout: 240_000 });

const PHOTO = new URL("./fixtures/photo-2.jpg", import.meta.url).pathname;

async function allocate(admin: Page, title: string, employee: string, priority = "Normal") {
  const form = admin.locator("form", { has: admin.getByRole("button", { name: "Allocate" }) });
  await form.getByLabel("New job").fill(title);
  const select = form.getByLabel("Allocate to");
  const value = await select.locator("option", { hasText: employee }).getAttribute("value");
  await select.selectOption(value!);
  await form.getByLabel("Priority").selectOption({ label: priority });
  await form.getByLabel("Due date").fill("2026-12-20");
  await form.getByLabel("Instructions for the employee").fill(`Instructions for ${title}.`);
  await form.getByRole("button", { name: "Allocate" }).click();
  await expect(admin.getByRole("cell", { name: title, exact: true })).toBeVisible();
}

test("VK allocates jobs, each employee sees only theirs, updates reach the board and the customer @mobile", async ({
  page,
  actor,
}) => {
  const suffix = randomMobile().slice(-4);
  const mobileA = randomMobile();
  const mobileB = randomMobile();
  const nameA = `E2E Murugan ${suffix}`;
  const nameB = `E2E Selvi ${suffix}`;

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  const tempA = await createEmployee(admin, nameA, mobileA);
  const tempB = await createEmployee(admin, nameB, mobileB);

  await open(admin, "/admin/orders/new");
  await admin.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await admin.locator("#no-name").fill("Work Customer");
  await admin.getByLabel("What to make").fill("Pooja room double door with lotus carving");
  await admin.getByRole("button", { name: "Create order" }).click();
  await expect(admin).toHaveURL(/\/admin\/orders\/VK-FO-\d{4}\?share=1#work$/);
  const orderNo = admin.url().match(/VK-FO-\d{4}/)![0];
  const link = new URL(await admin.getByLabel("Tracking link", { exact: true }).inputValue())
    .pathname;

  await allocate(admin, `Wood cutting ${suffix}`, nameA);
  await allocate(admin, `Hand carving ${suffix}`, nameA, "High");
  await allocate(admin, `Polishing ${suffix}`, nameB);
  await expect(admin.getByText("0 of 3")).toBeVisible();

  await firstEmployeeLogin(page, mobileA, tempA, "murugan-pass-123");
  await expect(page.getByText(`Hi, E2E`)).toBeVisible();
  await expect(page.getByRole("link", { name: /Pending \(2\)/ })).toBeVisible();
  await expect(page.getByText(`Wood cutting ${suffix}`).first()).toBeVisible();
  await expect(page.getByText(`Hand carving ${suffix}`).first()).toBeVisible();
  await expect(page.getByText(`Polishing ${suffix}`)).toHaveCount(0);

  await page.getByRole("link", { name: new RegExp(`Hand carving ${suffix}`) }).click();
  await expect(page).toHaveURL(/\/work\/[a-z0-9]+$/);
  const jobUrl = new URL(page.url()).pathname;
  await expect(page.getByRole("heading", { name: `Hand carving ${suffix}` })).toBeVisible();
  await expect(page.getByText(`Instructions for Hand carving ${suffix}.`)).toBeVisible();
  await expect(page.getByRole("main").getByText("High priority")).toBeVisible();
  await page
    .getByRole("radiogroup", { name: "Update work status" })
    .getByText("In Progress")
    .click();
  await page.locator("#wu-note-phone").fill("Shutters marked out, carving started.");
  await page.locator("#wu-photo-phone").setInputFiles(PHOTO);
  await expect(page.getByText(/· uploaded/)).toBeVisible();
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByText("✓ Saved as “In Progress”. Admin can see it now.")).toBeVisible();
  await expect(page.getByText("Shutters marked out, carving started.")).toBeVisible();

  await open(admin, "/admin/works");
  const inProgress = admin.getByRole("region", { name: "In Progress" });
  await expect(inProgress.getByText(`Hand carving ${suffix}`)).toBeVisible();
  await admin.getByLabel("Employee").selectOption({ label: nameA });
  await expect(admin).toHaveURL(/employee=/);
  await expect(admin.getByRole("region", { name: "Not Started" })).toContainText(
    /^Not Started1(?!\d)/,
  );
  await expect(admin.getByRole("region", { name: "In Progress" })).toContainText(
    /^In Progress1(?!\d)/,
  );
  await expect(admin.getByText(`Polishing ${suffix}`)).toHaveCount(0);

  await open(page, jobUrl);
  await page.getByRole("radiogroup", { name: "Update work status" }).getByText("Completed").click();
  await page.locator("#wu-note-phone").fill("Both shutters carved.");
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByText("✓ Saved as “Completed”. Admin has been notified.")).toBeVisible();
  expect(await mailTo("vk-admin@lakshmiwoodcurving.local", `${nameA} completed`)).not.toBeNull();

  await open(page, "/work?tab=completed");
  await expect(page.getByRole("link", { name: /Completed \(1\)/ })).toBeVisible();

  const customer = await actor();
  await open(customer, link);
  await expect(customer.getByRole("heading", { name: "Work status" })).toBeVisible();
  await expect(customer.getByText("1 of 3 done")).toBeVisible();
  await expect(customer.getByText(`Hand carving ${suffix}`)).toBeVisible();

  const other = await actor();
  await firstEmployeeLogin(other, mobileB, tempB, "selvi-pass-123");
  await expect(other.getByText(`Polishing ${suffix}`).first()).toBeVisible();
  await expect(other.getByText(`Hand carving ${suffix}`)).toHaveCount(0);
  await open(other, jobUrl);
  await expect(other.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
  await expect(other.getByText(`Instructions for Hand carving ${suffix}.`)).toHaveCount(0);
  await expect(other.getByText("Shutters marked out, carving started.")).toHaveCount(0);

  await open(admin, `/admin/orders/${orderNo}`);
  await expect(admin.getByText("1 of 3")).toBeVisible();
  await expect(admin.getByText(`${nameA} completed “Hand carving ${suffix}”`)).toBeVisible();
  await expect(admin.locator('img[alt="photo-2.jpg"]').first()).toBeVisible();

  await open(admin, `/admin/orders?q=${orderNo}`);
  await admin.getByLabel("Assigned to").selectOption({ label: nameB });
  await expect(admin).toHaveURL(/assigned=/);
  const row = admin.getByRole("row", { name: new RegExp(orderNo) });
  await expect(row).toContainText(`${nameA} +1`);
  await expect(row).toContainText("1 of 3 done");
  await expect(
    admin
      .getByRole("navigation", { name: "Order status" })
      .getByRole("link", { name: "All 1", exact: true }),
  ).toBeVisible();
});

test("employee desktop view shows the selected job next to the list", async ({ actor }) => {
  const mobile = randomMobile();
  const name = `E2E Ravi ${mobile.slice(-4)}`;
  const admin = await actor();
  await adminLogin(admin);
  const temp = await createEmployee(admin, name, mobile);
  await open(admin, "/admin/orders/new");
  await admin.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await admin.locator("#no-name").fill("Desk Customer");
  await admin.getByLabel("What to make").fill("Carved name board for the main door");
  await admin.getByRole("button", { name: "Create order" }).click();
  await expect(admin).toHaveURL(/#work$/);
  await allocate(admin, `Assembly ${mobile.slice(-4)}`, name, "High");

  const emp = await actor();
  await firstEmployeeLogin(emp, mobile, temp, "ravi-pass-1234");
  await expect(emp.getByText("Employee portal")).toBeVisible();
  await expect(emp.getByRole("heading", { name: `Assembly ${mobile.slice(-4)}` })).toBeVisible();
  const radios = emp.getByRole("radiogroup", { name: "Update work status" });
  await radios.locator("label", { hasText: "In Progress" }).click();
  await emp.getByRole("button", { name: "Save update" }).click();
  await expect(emp.getByText("✓ Saved as “In Progress”. Admin can see it now.")).toBeVisible();
});
