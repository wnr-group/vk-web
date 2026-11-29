import { adminLogin, DESKTOP, expect, open, randomMobile, test } from "./helpers";

test("stories show on the home page and have their own pages", async ({ actor }) => {
  const visitor = await actor(DESKTOP);
  await open(visitor, "/");
  await expect(
    visitor.getByRole("heading", { name: "From the Workshop", exact: true }),
  ).toBeVisible();
  await visitor.getByRole("link", { name: /From chisel to heirloom/ }).click();
  await expect(visitor).toHaveURL(/\/stories\/from-chisel-to-heirloom$/);
  await expect(
    visitor.getByRole("heading", { name: "From chisel to heirloom: how a teak door is carved" }),
  ).toBeVisible();
  await expect(visitor.getByRole("heading", { name: "Choosing the wood" })).toBeVisible();
});

test("admin edits page text and the website shows it", async ({ actor }) => {
  const words = `Workshop promise ${randomMobile().slice(-5)}`;
  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, "/admin/text");
  const home = admin.locator("#home");
  await home.getByLabel("Buy direct — title").fill(words);
  await home.getByRole("button", { name: /Save home page text/ }).click();
  await expect(home.getByText("Saved — the website is updated.")).toBeVisible();
  const visitor = await actor(DESKTOP);
  await open(visitor, "/");
  await expect(visitor.getByRole("heading", { name: words })).toBeVisible();
  await home.getByLabel("Buy direct — title").fill("");
  await home.getByRole("button", { name: /Save home page text/ }).click();
  await expect(home.getByText("Saved — the website is updated.")).toBeVisible();
});

test("track page links to an example tracking page and employees show work counts", async ({
  actor,
}) => {
  const visitor = await actor(DESKTOP);
  await open(visitor, "/track");
  await visitor.getByRole("link", { name: "See an example tracking page →" }).click();
  await expect(visitor).toHaveURL(/\/t\/[\w-]+$/);
  await expect(visitor.getByText("Carved name board — teak, 36 × 12 in").first()).toBeVisible();

  const admin = await actor(DESKTOP);
  await adminLogin(admin);
  await open(admin, "/admin/employees");
  await expect(admin.getByRole("columnheader", { name: "Open jobs" })).toBeVisible();
  await expect(admin.getByRole("columnheader", { name: "Done (30 d)" })).toBeVisible();
});
