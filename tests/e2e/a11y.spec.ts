import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { adminLogin, DESKTOP, expect, open, test } from "./helpers";

test.describe.configure({ timeout: 180_000 });

async function audit(page: Page, path: string) {
  await open(page, path);
  await page.waitForLoadState("networkidle");
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      path,
      rule: v.id,
      impact: v.impact,
      help: v.help,
      targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    }));
}

const PUBLIC_PAGES = [
  "/",
  "/products",
  "/about",
  "/contact",
  "/custom-made",
  "/custom-made/furnished",
  "/custom-made/semi-furnished/floral-pooja-door-panel",
  "/custom-made/free-order",
  "/cart",
  "/track",
  "/terms",
  "/stories",
  "/stories/from-chisel-to-heirloom",
  "/wholesale/login",
  "/wholesale/register",
  "/staff/login",
];

test("public pages have no serious accessibility issues", async ({ actor }) => {
  const page = await actor(DESKTOP);
  const problems = [];
  for (const path of PUBLIC_PAGES) problems.push(...(await audit(page, path)));
  expect(problems, JSON.stringify(problems, null, 2)).toEqual([]);
});

test("admin and wholesale pages have no serious accessibility issues", async ({ actor }) => {
  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  const problems = [];
  for (const path of [
    "/admin",
    "/admin/orders",
    "/admin/works",
    "/admin/quotes",
    "/admin/buyers",
    "/admin/notifications",
    "/admin/settings",
    "/admin/employees",
    "/admin/stories",
    "/admin/text",
  ])
    problems.push(...(await audit(admin, path)));

  const buyer = await actor(DESKTOP);
  await open(buyer, "/wholesale/login");
  await buyer.locator("#ws-u").fill("buyer@lakshmiwoodcurving.local");
  await buyer.locator("#ws-pw").fill("buyer-local-2026");
  await buyer.getByRole("button", { name: "Log in to wholesale" }).click();
  await expect(buyer).toHaveURL(/\/wholesale$/);
  for (const path of ["/wholesale", "/wholesale/quote", "/wholesale/quotes"])
    problems.push(...(await audit(buyer, path)));
  expect(problems, JSON.stringify(problems, null, 2)).toEqual([]);
});
