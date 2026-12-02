import type { Page } from "@playwright/test";
import {
  adminLogin,
  createEmployee,
  DESKTOP,
  expect,
  firstEmployeeLogin,
  MAILPIT,
  open,
  randomMobile,
  staffLogin,
  test,
} from "./helpers";

test.describe.configure({ mode: "serial", timeout: 240_000 });

const PHOTO = new URL("./fixtures/photo-1.jpg", import.meta.url).pathname;

async function signedInAdmin(actor: (o?: typeof DESKTOP) => Promise<Page>) {
  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  return admin;
}

async function newOrder(admin: Page, what: string) {
  await open(admin, "/admin/orders/new");
  await admin.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await admin.locator("#no-name").fill("Team Test Customer");
  await admin.getByLabel("What to make").fill(what);
  await admin.getByRole("button", { name: "Create order" }).click();
  await expect(admin).toHaveURL(/\/admin\/orders\/VK-FO-\d{4}\?share=1#work$/);
  return admin.url().match(/VK-FO-\d{4}/)![0];
}

async function allocate(admin: Page, title: string, employee: string) {
  const form = admin.locator("form", { has: admin.getByRole("button", { name: "Allocate" }) });
  await form.getByLabel("New job").fill(title);
  const select = form.getByLabel("Allocate to");
  const value = await select.locator("option", { hasText: employee }).getAttribute("value");
  await select.selectOption(value!);
  await form.getByRole("button", { name: "Allocate" }).click();
  await expect(admin.getByRole("cell", { name: title, exact: true })).toBeVisible();
}

function editForm(admin: Page) {
  return admin.locator("form", { has: admin.getByRole("button", { name: "Save job" }) });
}

async function openJobEditor(admin: Page, orderNo: string, title: string) {
  await open(admin, `/admin/orders/${orderNo}`);
  await admin.getByRole("button", { name: `Edit ${title}` }).click();
  await expect(editForm(admin)).toBeVisible();
}

async function jobIdFor(emp: Page, title: string) {
  await open(emp, "/work");
  const href = await emp
    .getByRole("link", { name: new RegExp(title) })
    .first()
    .getAttribute("href");
  return new URL(href!, "http://x").searchParams.get("job")!;
}

async function postUpdate(emp: Page, jobId: string, status: string | null, note: string) {
  await open(emp, `/work/${jobId}`);
  if (status)
    await emp.getByRole("radiogroup", { name: "Update work status" }).getByText(status).click();
  await emp.locator("#wu-note-phone").fill(note);
  await emp.getByRole("button", { name: "Save update" }).click();
}

async function submitAndWait(page: Page, button: string) {
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.status() === 200),
    page.getByRole("button", { name: button }).click(),
  ]);
}

async function mailCount(subject: string) {
  const res = await fetch(
    `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`subject:"${subject}"`)}`,
  );
  const data = (await res.json()) as { messages?: unknown[] };
  return data.messages?.length ?? 0;
}

test("admin edits an employee, resets their password, and deactivates then reactivates them", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const mobile = randomMobile();
  const otherMobile = randomMobile();
  const name = `E2E Kumar ${mobile.slice(-4)}`;
  const temp = await createEmployee(admin, name, mobile);
  await createEmployee(admin, `E2E Other ${otherMobile.slice(-4)}`, otherMobile);

  const emp = await actor();
  await firstEmployeeLogin(emp, mobile, temp, "kumar-pass-123");

  await open(admin, "/admin/employees");
  await admin
    .getByRole("row", { name: new RegExp(name) })
    .getByRole("link", { name: "Edit" })
    .click();
  await expect(admin.getByRole("heading", { name: `Edit ${name}` })).toBeVisible();
  await admin.getByLabel("Mobile (login)").fill(otherMobile);
  await admin.getByRole("button", { name: "Save changes" }).click();
  await expect(
    admin.getByText("Another staff member already uses this mobile number").first(),
  ).toBeVisible();

  const renamed = `${name} Senior`;
  await admin.getByLabel("Full name").fill(renamed);
  await admin.getByLabel("Mobile (login)").fill(mobile);
  await admin.getByLabel("Skill / team").selectOption({ label: "Polishing" });
  await admin.getByRole("button", { name: "Save changes" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await expect(admin.getByLabel("Skill / team")).toHaveValue("POLISHING");
  const email = `kumar${mobile.slice(-4)}@example.com`;
  await admin.getByLabel("Email (optional)").fill(email);
  await submitAndWait(admin, "Save changes");
  await expect(admin.getByLabel("Skill / team")).toHaveValue("POLISHING");
  await open(admin, "/admin/employees");
  const row = admin.getByRole("row", { name: new RegExp(renamed) });
  await expect(row).toContainText("Polishing");
  await row.getByRole("link", { name: "Edit" }).click();
  await expect(admin.getByLabel("Email (optional)")).toHaveValue(email);
  const staffCode = (await row.locator(".font-mono").textContent())!.trim();

  await open(emp, "/work");
  await expect(emp.getByText(renamed).first()).toBeVisible();

  await row.getByRole("link", { name: "Reset password" }).click();
  await admin.locator("#reset").getByRole("button", { name: "Reset password" }).click();
  const card = admin.getByRole("status").filter({ hasText: `Login ready for ${renamed}` });
  await expect(card).toBeVisible();
  const newTemp = (await card.locator("dd.font-mono").textContent())!.trim();

  await open(emp, "/work");
  await expect(emp).toHaveURL(/\/staff\/login\?expired=1/);
  await staffLogin(emp, mobile, "kumar-pass-123");
  await expect(emp.getByText("don't match")).toBeVisible();
  await staffLogin(emp, staffCode, newTemp);
  await expect(emp).toHaveURL(/\/staff\/change-password/);
  await open(emp, "/work");
  await expect(emp).toHaveURL(/\/staff\/change-password/);
  await open(emp, "/admin");
  await expect(emp).not.toHaveURL(/\/admin/);

  await open(emp, "/staff/change-password");
  await emp.getByLabel("Temporary password").fill(newTemp);
  await emp.getByLabel("New password", { exact: true }).fill(newTemp);
  await emp.getByLabel("Repeat new password").fill(newTemp);
  await emp.getByRole("button", { name: "Save password" }).click();
  await expect(emp.getByText("Choose a password different from the current one")).toBeVisible();
  await emp.getByLabel("Temporary password").fill(newTemp);
  await emp.getByLabel("New password", { exact: true }).fill("kumar-pass-456");
  await emp.getByLabel("Repeat new password").fill("kumar-pass-457");
  await emp.getByRole("button", { name: "Save password" }).click();
  await expect(emp.getByText("The two passwords don't match")).toBeVisible();
  await emp.getByLabel("Temporary password").fill(newTemp);
  await emp.getByLabel("New password", { exact: true }).fill("kumar-pass-456");
  await emp.getByLabel("Repeat new password").fill("kumar-pass-456");
  await emp.getByRole("button", { name: "Save password" }).click();
  await expect(emp).toHaveURL(/\/work$/);

  await open(admin, "/admin/employees");
  admin.once("dialog", (dialog) => dialog.dismiss());
  await row.getByRole("button", { name: "Deactivate" }).click();
  await expect(row.getByText("Active", { exact: true })).toBeVisible();
  await open(emp, "/work");
  await expect(emp).toHaveURL(/\/work$/);

  admin.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Deactivate" }).click();
  await expect(row.getByText("Deactivated")).toBeVisible();
  await open(emp, "/work");
  await expect(emp).toHaveURL(/\/staff\/login\?expired=1/);
  await staffLogin(emp, mobile, "kumar-pass-456");
  await expect(emp.getByText("deactivated")).toBeVisible();

  await row.getByRole("button", { name: "Activate" }).click();
  await expect(row.getByText("Active", { exact: true })).toBeVisible();
  await staffLogin(emp, staffCode.toLowerCase(), "kumar-pass-456");
  await expect(emp).toHaveURL(/\/work$/);
});

test("an employee promoted to admin gets the admin panel and loses it when changed back", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const mobile = randomMobile();
  const name = `E2E Lakshmi ${mobile.slice(-4)}`;
  const temp = await createEmployee(admin, name, mobile);
  const emp = await actor();
  await firstEmployeeLogin(emp, mobile, temp, "lakshmi-pass-1");

  await open(admin, "/admin/settings");
  const row = admin.getByRole("row", { name: new RegExp(name) });
  await row.getByRole("button", { name: "Make admin" }).click();
  await expect(row.getByText("Admin", { exact: true })).toBeVisible();

  await open(emp, "/work");
  await expect(emp).toHaveURL(/\/staff\/login\?expired=1/);
  await staffLogin(emp, mobile, "lakshmi-pass-1");
  await expect(emp).toHaveURL(/\/admin$/);
  await open(emp, "/admin/employees");
  await expect(emp.getByRole("heading", { name: "Employees" })).toBeVisible();

  await open(admin, "/admin/settings");
  await row.getByRole("button", { name: "Make employee" }).click();
  await expect(row.getByText("Employee", { exact: true })).toBeVisible();
  await open(emp, "/admin/employees");
  await expect(emp).toHaveURL(/\/staff\/login/);
  await staffLogin(emp, mobile, "lakshmi-pass-1");
  await expect(emp).toHaveURL(/\/work$/);
  await open(emp, "/admin/settings");
  await expect(emp).toHaveURL(/\/work$/);
});

test("job rules: remove before start, reassign, cancelled orders, completion email once, inactive employees", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const s = randomMobile().slice(-4);
  const mobileA = randomMobile();
  const mobileB = randomMobile();
  const nameA = `E2E Arjun ${s}`;
  const nameB = `E2E Banu ${s}`;
  const tempA = await createEmployee(admin, nameA, mobileA);
  const tempB = await createEmployee(admin, nameB, mobileB);
  const orderNo = await newOrder(admin, "Teak main door with brass studs");
  const carving = `Carving ${s}`;
  const sanding = `Sanding ${s}`;
  const fitting = `Fitting ${s}`;
  await allocate(admin, carving, nameA);
  await allocate(admin, sanding, nameA);
  await allocate(admin, fitting, nameA);

  await admin.getByRole("button", { name: `Edit ${sanding}` }).click();
  admin.once("dialog", (dialog) => dialog.accept());
  await editForm(admin).getByRole("button", { name: "Remove job" }).click();
  await expect(admin.getByRole("cell", { name: sanding, exact: true })).toHaveCount(0);

  const empA = await actor();
  await firstEmployeeLogin(empA, mobileA, tempA, "arjun-pass-123");
  await expect(empA.getByText(sanding)).toHaveCount(0);
  const carvingId = await jobIdFor(empA, carving);
  const fittingId = await jobIdFor(empA, fitting);

  await postUpdate(empA, fittingId, null, "Measured the frame, waiting for wood.");
  await expect(empA.getByText("Measured the frame, waiting for wood.")).toBeVisible();
  await postUpdate(empA, carvingId, "In Progress", "Started the border.");
  await expect(empA.getByText("✓ Saved as “In Progress”. Admin can see it now.")).toBeVisible();

  await openJobEditor(admin, orderNo, fitting);
  admin.once("dialog", (dialog) => dialog.accept());
  await editForm(admin).getByRole("button", { name: "Remove job" }).click();
  await expect(admin.getByText(/already started or updated this job/)).toBeVisible();

  await openJobEditor(admin, orderNo, carving);
  await expect(editForm(admin).getByRole("button", { name: "Remove job" })).toHaveCount(0);

  const stale = await actor();
  await staffLogin(stale, mobileA, "arjun-pass-123");
  await expect(stale).toHaveURL(/\/work$/);
  await open(stale, `/work/${carvingId}`);
  await expect(stale.getByRole("heading", { name: carving })).toBeVisible();

  const form = editForm(admin);
  const toB = await form
    .getByLabel("Allocate to")
    .locator("option", { hasText: nameB })
    .getAttribute("value");
  await form.getByLabel("Allocate to").selectOption(toB!);
  await form.getByLabel("Priority").selectOption({ label: "High" });
  await form.getByLabel("Due date").fill("2026-12-24");
  await form.getByRole("button", { name: "Save job" }).click();
  await expect(admin.getByText("Job saved.")).toBeVisible();
  await expect(admin.getByText(`Reassigned “${carving}” from ${nameA} to ${nameB}`)).toBeVisible();
  await expect(form.getByLabel("Allocate to")).toHaveValue(toB!);
  await form.getByLabel("Due date").fill("2026-12-26");
  await submitAndWait(admin, "Save job");
  await open(admin, `/admin/orders/${orderNo}`);
  await expect(admin.getByRole("row", { name: new RegExp(`^${carving} ${nameB}`) })).toBeVisible();

  await stale
    .getByRole("radiogroup", { name: "Update work status" })
    .getByText("Completed")
    .click();
  await stale.getByRole("button", { name: "Save update" }).click();
  await expect(stale.getByText("This job is not allotted to you.")).toBeVisible();
  await open(empA, `/work/${carvingId}`);
  await expect(empA.getByRole("heading", { name: "This page does not exist." })).toBeVisible();
  await open(empA, "/work");
  await expect(empA.getByText(carving)).toHaveCount(0);

  const empB = await actor();
  await firstEmployeeLogin(empB, mobileB, tempB, "banu-pass-1234");
  await open(empB, `/work/${carvingId}`);
  await expect(empB.getByRole("main").getByText("High priority")).toBeVisible();
  await expect(empB.getByText("Started the border.")).toBeVisible();
  await postUpdate(empB, carvingId, "Completed", "Border and centre done.");
  await expect(empB.getByText("✓ Saved as “Completed”. Admin has been notified.")).toBeVisible();
  await empB.locator("#wu-photo-phone").setInputFiles(PHOTO);
  await expect(empB.getByText(/· uploaded/)).toBeVisible();
  await empB.locator("#wu-note-phone").fill("Photo of the finished door.");
  await empB.getByRole("button", { name: "Save update" }).click();
  await expect(empB.getByText("Photo of the finished door.")).toBeVisible();
  await postUpdate(empB, carvingId, "In Progress", "Customer asked for deeper grooves.");
  await expect(empB.getByText("✓ Saved as “In Progress”. Admin can see it now.")).toBeVisible();
  await postUpdate(empB, carvingId, "Completed", "Grooves deepened.");
  await expect(empB.getByText("✓ Saved as “Completed”. Admin has been notified.")).toBeVisible();
  await empB.waitForTimeout(2000);
  expect(await mailCount(`${nameB} completed`)).toBe(1);

  await open(empB, `/work/${carvingId}`);
  await empB.getByRole("button", { name: "Save update" }).click();
  await expect(empB.getByText("Change the status, write a note or add a photo.")).toBeVisible();

  await open(admin, "/admin/employees");
  const rowA = admin.getByRole("row", { name: new RegExp(nameA) });
  await expect(rowA.getByRole("cell").nth(3)).toHaveText("1");
  admin.once("dialog", (dialog) => {
    expect(dialog.message()).toContain("1 open job stays with them");
    void dialog.accept();
  });
  await rowA.getByRole("button", { name: "Deactivate" }).click();
  await expect(rowA.getByText("Deactivated")).toBeVisible();
  await expect(rowA.getByText("reassign")).toBeVisible();
  await rowA.getByRole("link", { name: "1", exact: true }).click();
  await expect(admin).toHaveURL(/\/admin\/works\?employee=/);
  await expect(admin.getByLabel("Employee").locator("option:checked")).toHaveText(
    `${nameA} (inactive)`,
  );
  await expect(admin.getByRole("region", { name: "Not Started" })).toContainText(fitting);

  await openJobEditor(admin, orderNo, fitting);
  await expect(editForm(admin).getByLabel("Allocate to").locator("option:checked")).toHaveText(
    `${nameA} (inactive)`,
  );
  await editForm(admin).getByLabel("Instructions for the employee").fill("Use brass hinges.");
  await editForm(admin).getByRole("button", { name: "Save job" }).click();
  await expect(admin.getByText("Job saved.")).toBeVisible();
  await expect(admin.getByRole("row", { name: new RegExp(`^${fitting} ${nameA}`) })).toBeVisible();

  await admin.getByRole("button", { name: "Cancel order" }).click();
  await admin.getByLabel("Why is this order cancelled?").fill("Customer moved house");
  await admin.getByRole("button", { name: "Cancel this order" }).click();
  await expect(admin.getByRole("button", { name: "Reopen order" })).toBeVisible();
  await expect(
    admin.getByText("This order is cancelled — reopen it to allocate work."),
  ).toBeVisible();
  await admin.getByRole("button", { name: `Edit ${carving}` }).click();
  await editForm(admin).getByRole("button", { name: "Save job" }).click();
  await expect(
    admin.getByText("This order is cancelled. Reopen it before changing its work."),
  ).toBeVisible();

  await open(empB, "/work?tab=completed");
  await expect(empB.getByText(carving)).toHaveCount(0);
  await open(empB, `/work/${carvingId}`);
  await expect(empB.getByRole("heading", { name: "This page does not exist." })).toBeVisible();

  await open(admin, `/admin/orders/${orderNo}`);
  await admin.getByRole("button", { name: "Reopen order" }).click();
  await expect(admin.getByRole("button", { name: "Cancel order" })).toBeVisible();
  await open(empB, "/work?tab=completed");
  await expect(empB.locator(":visible", { hasText: carving }).last()).toBeVisible();
});

test("admin edits a product's price and stock twice in a row, archives and restores it", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const name = `E2E Rosewood Box ${Date.now().toString().slice(-6)}`;
  await open(admin, "/admin/products/new");
  await admin.getByLabel("Product name").fill(name);
  await admin.getByLabel("Category").selectOption({ label: "Deity carvings" });
  await admin.locator("#p-photos").setInputFiles(PHOTO);
  await expect(admin.locator("li img")).toHaveCount(1);
  await admin.getByText("Custom-made › Furnished").click();
  await admin.getByLabel("Fixed price", { exact: true }).check();
  await admin.getByLabel("Price (₹, incl. GST)").fill("4,500");
  await admin.getByLabel("In stock").fill("3");
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin).toHaveURL(/\/admin\/products\/[a-z0-9]+\?created=1/);
  const editUrl = new URL(admin.url()).pathname;

  await admin.getByLabel("Price (₹, incl. GST)").fill("4,800");
  await admin.getByLabel("In stock").fill("5");
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await expect(admin.getByLabel("In stock")).toHaveValue("5");
  await expect(admin.getByLabel("Price (₹, incl. GST)")).toHaveValue(/4,?800/);

  await admin.getByLabel("In stock").fill("4");
  await submitAndWait(admin, "Save product");
  await expect(admin.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await expect(admin.getByText(/Stock changed while you were editing/)).toHaveCount(0);
  await expect(admin.getByLabel("Category").locator("option:checked")).toHaveText("Deity carvings");

  const other = await signedInAdmin(actor);
  await open(other, editUrl);
  await other.getByLabel("In stock").fill("2");
  await other.getByRole("button", { name: "Save product" }).click();
  await expect(other.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();

  await admin.getByLabel("In stock").fill("9");
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin.getByText(/Stock changed while you were editing/).first()).toBeVisible();
  await expect(admin.getByLabel("In stock")).toHaveValue("9");

  const visitor = await actor();
  await open(visitor, `/products?q=${encodeURIComponent(name)}`);
  await visitor.getByRole("link", { name }).first().click();
  await expect(visitor.getByRole("heading", { name })).toBeVisible();
  await expect(visitor.getByText("₹4,800").first()).toBeVisible();
  const productUrl = new URL(visitor.url()).pathname;

  await open(admin, editUrl);
  await admin.getByRole("button", { name: "Archive product" }).click();
  await expect(admin).toHaveURL(/tab=archived/);
  await expect(admin.getByRole("link", { name }).first()).toBeVisible();
  await open(visitor, productUrl);
  await expect(visitor.getByRole("heading", { name })).toHaveCount(0);

  await open(admin, editUrl);
  await admin.getByRole("button", { name: "Restore product" }).click();
  await expect(admin.getByRole("button", { name: "Archive product" })).toBeVisible();
  await open(visitor, productUrl);
  await expect(visitor.getByRole("heading", { name })).toBeVisible();
});

test("categories and tags: add, hide, confirm before delete, deleted tags don't break product saves", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const stamp = Date.now().toString().slice(-6);
  const catName = `E2E Panels ${stamp}`;
  await open(admin, "/admin/categories");
  await admin.locator("#new-name").fill(catName);
  await admin.locator("#new-groups").fill("Thickness: 12 mm, 18 mm");
  await admin.getByRole("button", { name: "Add category" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Category added." })).toBeVisible();
  await open(admin, "/admin/categories");
  await admin.locator("#new-name").fill(catName);
  await admin.getByRole("button", { name: "Add category" }).click();
  await expect(
    admin.getByText("Another category already uses this web address").first(),
  ).toBeVisible();

  const tagName = `E2E Festive ${stamp}`;
  await open(admin, "/admin/tags");
  await admin.locator("#new-tag-name").fill(tagName);
  await admin.getByRole("button", { name: "Add tag" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Tag added." })).toBeVisible();

  await open(admin, "/admin/products/new");
  const productName = `E2E Panel ${stamp}`;
  await admin.getByLabel("Product name").fill(productName);
  await admin.getByLabel("Category").selectOption({ label: catName });
  await admin.getByLabel("18 mm").check();
  await admin.getByLabel(tagName).check();
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin).toHaveURL(/\/admin\/products\/[a-z0-9]+\?created=1/);
  const editUrl = new URL(admin.url()).pathname;

  const visitor = await actor();
  await open(visitor, `/products?q=${encodeURIComponent(productName)}`);
  await expect(visitor.getByRole("link", { name: productName }).first()).toBeVisible();

  const other = await signedInAdmin(actor);
  await open(other, "/admin/tags");
  const tagCard = other.locator("li", { hasText: tagName });
  await expect(tagCard).toContainText("1 product");
  other.once("dialog", (dialog) => dialog.dismiss());
  await tagCard.getByRole("button", { name: `Delete ${tagName}` }).click();
  await open(other, "/admin/tags");
  await expect(other.locator("li", { hasText: tagName })).toHaveCount(1);
  other.once("dialog", (dialog) => {
    expect(dialog.message()).toContain("removed from 1 product");
    void dialog.accept();
  });
  await other
    .locator("li", { hasText: tagName })
    .getByRole("button", { name: `Delete ${tagName}` })
    .click();
  await expect(other.locator("li", { hasText: tagName })).toHaveCount(0);

  await admin.getByLabel("Short spec line").fill("Teak · 18 mm");
  await admin.getByRole("button", { name: "Save product" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await open(admin, editUrl);
  await expect(admin.getByLabel("Short spec line")).toHaveValue("Teak · 18 mm");

  await open(admin, "/admin/categories");
  const catCard = admin.locator("li", { hasText: catName });
  await catCard.locator("summary", { hasText: "Edit" }).click();
  await catCard.getByLabel("Active (shown on the website)").uncheck();
  await catCard.getByRole("button", { name: "Save" }).click();
  await expect(catCard.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await open(visitor, `/products?q=${encodeURIComponent(productName)}`);
  await expect(visitor.getByRole("link", { name: productName })).toHaveCount(0);
});

test("stories and FAQs: create, publish, unpublish and delete with confirmation", async ({
  actor,
}) => {
  const admin = await signedInAdmin(actor);
  const title = `E2E Story of a temple door ${Date.now().toString().slice(-6)}`;
  await open(admin, "/admin/stories/new");
  await admin.getByLabel("Title").fill(title);
  await admin.getByLabel("Label").fill("Craft");
  await admin.getByLabel("Short summary").fill("How our carvers shaped a temple door in teak.");
  await admin
    .getByLabel("Story")
    .fill("## The wood\n\nWe chose seasoned Burma teak for strength.\n\n- Hand carved\n- Polished");
  await admin.getByLabel("Published — show on the website").check();
  await admin.getByRole("button", { name: "Save story" }).click();
  await expect(admin).toHaveURL(/\/admin\/stories\/[a-z0-9]+\?created=1/);
  const storyAdminUrl = new URL(admin.url()).pathname;

  const visitor = await actor();
  await open(visitor, "/stories");
  await visitor.getByRole("link", { name: title }).first().click();
  await expect(visitor.getByRole("heading", { name: title })).toBeVisible();
  await expect(visitor.getByRole("heading", { name: "The wood" })).toBeVisible();
  const storyUrl = new URL(visitor.url()).pathname;

  await admin.getByLabel("Published — show on the website").uncheck();
  await admin.getByRole("button", { name: "Save story" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await open(visitor, storyUrl);
  await expect(visitor.getByRole("heading", { name: title })).toHaveCount(0);

  admin.once("dialog", (dialog) => dialog.dismiss());
  await admin.getByRole("button", { name: "Delete" }).click();
  await open(admin, storyAdminUrl);
  await expect(admin.getByLabel("Title")).toHaveValue(title);
  admin.once("dialog", (dialog) => dialog.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin).toHaveURL(/\/admin\/stories$/);
  await expect(admin.getByRole("row", { name: new RegExp(title) })).toHaveCount(0);

  const question = `E2E Do you carve in rosewood ${Date.now().toString().slice(-5)}?`;
  await open(admin, "/admin/content?section=faqs");
  const homeFaqs = admin.locator("section", {
    has: admin.getByRole("heading", { name: "Home page" }),
  });
  await homeFaqs.getByLabel("Question").first().fill(question);
  await homeFaqs.getByLabel("Answer").first().fill("Yes, on request, for small pieces.");
  await homeFaqs.getByRole("button", { name: /Add/ }).first().click();
  await expect(homeFaqs.getByText(question).first()).toBeVisible();

  await open(admin, "/admin/content?section=faqs");
  admin.once("dialog", (dialog) => dialog.accept());
  await admin.getByRole("button", { name: `Delete ${question}` }).click();
  await expect(admin.getByRole("button", { name: `Delete ${question}` })).toHaveCount(0);
});
