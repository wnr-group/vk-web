import {
  test as base,
  expect,
  type BrowserContext,
  type BrowserContextOptions,
  type Page,
} from "@playwright/test";

export const ADMIN = {
  login: process.env.E2E_ADMIN_LOGIN ?? "admin@lakshmiwoodcurving.local",
  password: process.env.E2E_ADMIN_PASSWORD ?? "admin-local-2026",
};
export const MAILPIT = process.env.MAILPIT_URL ?? "http://mail:8025";

function rand(max: number) {
  return Math.floor(Math.random() * (max + 1));
}

export function randomIp() {
  return `10.${rand(255)}.${rand(255)}.${rand(254) + 1}`;
}

export function randomMobile() {
  return `9${String(rand(999_999_999)).padStart(9, "0")}`;
}

export const DESKTOP: BrowserContextOptions = {
  viewport: { width: 1440, height: 900 },
  isMobile: false,
  hasTouch: false,
};

const SKIP_POPUP = () => window.localStorage.setItem("vk_newsletter_popup_v1", "1");

export const test = base.extend<{ actor: (options?: BrowserContextOptions) => Promise<Page> }>({
  extraHTTPHeaders: async ({}, use) => {
    await use({ "x-forwarded-for": randomIp() });
  },
  context: async ({ context }, use) => {
    await context.addInitScript(SKIP_POPUP);
    await use(context);
  },
  actor: async ({ browser, contextOptions }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (options?: BrowserContextOptions) => {
      const context = await browser.newContext({
        ...contextOptions,
        ...options,
        extraHTTPHeaders: { "x-forwarded-for": randomIp() },
      });
      await context.addInitScript(SKIP_POPUP);
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
});

export { expect };

export async function open(page: Page, url: string) {
  await page.goto(url, { waitUntil: "load" });
}

export async function staffLogin(page: Page, login: string, password: string) {
  await open(page, "/staff/login");
  await page.getByLabel("Email, mobile or staff ID").fill(login);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export async function adminLogin(page: Page) {
  await staffLogin(page, ADMIN.login, ADMIN.password);
  await expect(page).toHaveURL(/\/admin$/);
}

export async function mailTo(address: string, subjectIncludes: string) {
  for (let i = 0; i < 20; i++) {
    const res = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`,
    );
    const data = (await res.json()) as { messages?: { Subject: string }[] };
    const hit = data.messages?.find((m) => m.Subject.includes(subjectIncludes));
    if (hit) return hit;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

export async function createEmployee(admin: Page, name: string, mobile: string) {
  await open(admin, "/admin/employees?add=1");
  await admin.getByLabel("Full name").fill(name);
  await admin.getByLabel("Mobile (login)").fill(mobile);
  await admin.getByRole("button", { name: "Create login" }).click();
  const card = admin.getByRole("status");
  await expect(card).toContainText(`Login ready for ${name}`);
  return (await card.locator("dd.font-mono").textContent())!.trim();
}

export async function firstEmployeeLogin(
  page: Page,
  mobile: string,
  temp: string,
  password: string,
) {
  await staffLogin(page, mobile, temp);
  await expect(page).toHaveURL(/\/staff\/change-password/);
  await page.getByLabel("Temporary password").fill(temp);
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Repeat new password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/work$/);
}
