import {
  adminLogin,
  createEmployee,
  expect,
  open,
  randomMobile,
  staffLogin,
  test,
} from "./helpers";

test.describe.configure({ mode: "serial", timeout: 120_000 });

test("signed-out visitors are sent to the staff login", async ({ page }) => {
  await open(page, "/admin/quotes?tab=enquiries");
  await expect(page).toHaveURL(/\/staff\/login\?next=%2Fadmin%2Fquotes/);
});

test("wrong password shows a clear message", async ({ actor }) => {
  const page = await actor();
  await staffLogin(page, "admin@lakshmiwoodcurving.local", "definitely-wrong");
  await expect(page.getByText("don't match")).toBeVisible();
});

test("admin sees a new enquiry and marks it replied", async ({ actor }) => {
  const visitor = await actor();
  await open(visitor, "/contact");
  await visitor.getByLabel("Full name").fill("Admin Flow Tester");
  await visitor.getByLabel("Phone / WhatsApp").fill(randomMobile());
  await visitor.getByLabel("Message").fill("Do you deliver to Bengaluru?");
  await visitor.getByText("Something else").click();
  await visitor.getByRole("button", { name: "Send enquiry" }).click();
  const ref = (await visitor.getByRole("status").textContent())!.match(/ENQ-\d{4}/)![0];

  const admin = await actor();
  await adminLogin(admin);
  await open(admin, `/admin/quotes?tab=enquiries&q=${ref}`);
  await admin.getByRole("link", { name: ref }).click();
  await expect(admin.getByRole("heading", { name: ref })).toBeVisible();
  await expect(
    admin.locator("p:visible", { hasText: "Do you deliver to Bengaluru?" }),
  ).toBeVisible();
  await admin.locator("label:visible", { hasText: "We have replied" }).click();
  await admin.getByLabel("Internal note").fill("Replied on WhatsApp: yes, 5–8 days.");
  await admin.getByRole("button", { name: "Save" }).click();
  await expect(admin.getByRole("status")).toContainText("Saved");
  await open(admin, `/admin/quotes?tab=enquiries&q=${ref}&status=REPLIED`);
  await expect(admin.getByRole("link", { name: ref })).toBeVisible();
});

test("employee lifecycle: create, forced password change, no admin access, deactivate", async ({
  actor,
}) => {
  const admin = await actor();
  await adminLogin(admin);
  const mobile = randomMobile();
  const name = `E2E Carver ${mobile.slice(-4)}`;
  const temp = await createEmployee(admin, name, mobile);

  const emp = await actor();
  await staffLogin(emp, mobile, temp);
  await expect(emp).toHaveURL(/\/staff\/change-password/);
  await emp.getByLabel("Temporary password").fill(temp);
  await emp.getByLabel("New password", { exact: true }).fill("carver-pass-123");
  await emp.getByLabel("Repeat new password").fill("carver-pass-123");
  await emp.getByRole("button", { name: "Save password" }).click();
  await expect(emp).toHaveURL(/\/work$/);
  await expect(emp.getByText(name).first()).toBeVisible();

  await open(emp, "/admin");
  await expect(emp).toHaveURL(/\/work$/);

  await open(admin, "/admin/employees");
  const row = admin.getByRole("row", { name: new RegExp(name) });
  admin.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Deactivate" }).click();
  await expect(row.getByText("Deactivated")).toBeVisible();

  await open(emp, "/work");
  await expect(emp).toHaveURL(/\/staff\/login\?expired=1/);
  await expect(emp.getByText("Your session has ended")).toBeVisible();
  await staffLogin(emp, mobile, "carver-pass-123");
  await expect(emp.getByText("deactivated")).toBeVisible();
});

test("five wrong passwords lock the account", async ({ actor }) => {
  const admin = await actor();
  await adminLogin(admin);
  const mobile = randomMobile();
  await createEmployee(admin, `E2E Lock ${mobile.slice(-4)}`, mobile);

  const page = await actor();
  for (let i = 0; i < 4; i++) {
    await staffLogin(page, mobile, `wrong-${i}-password`);
    await expect(page.getByText("don't match")).toBeVisible();
  }
  await staffLogin(page, mobile, "wrong-final-password");
  await expect(page.getByText("locked for 15 minutes")).toBeVisible();
});

test("admin can log out", async ({ actor }) => {
  const admin = await actor();
  await adminLogin(admin);
  await admin.getByRole("button", { name: "Log out" }).click();
  await expect(admin).toHaveURL(/\/staff\/login/);
  await open(admin, "/admin");
  await expect(admin).toHaveURL(/\/staff\/login/);
});
