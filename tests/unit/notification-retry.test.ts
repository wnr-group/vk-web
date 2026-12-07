import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  notificationLog: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  sendMail: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: { notificationLog: mocks.notificationLog } }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail: mocks.sendMail }) } }));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  mocks.notificationLog.findUnique.mockResolvedValue({
    channel: "EMAIL", to: "buyer@example.com", template: "receipt", status: "FAILED",
    bodyHtml: "<p>Receipt</p>", subject: "Receipt",
  });
});
afterEach(() => vi.unstubAllEnvs());

it.each(["skipped", "failed", "sent"])("reports a %s resend accurately", async (result) => {
  vi.stubEnv("SMTP_HOST", result === "skipped" ? "" : "smtp.example.com");
  if (result === "failed") mocks.sendMail.mockRejectedValue(new Error("Connection refused"));
  const { resendNotification } = await import("@/lib/services/mailer");
  expect((await resendNotification("mail")).ok).toBe(result === "sent");
  expect(mocks.notificationLog.update).toHaveBeenCalledTimes(result === "sent" ? 1 : 0);
  expect(mocks.notificationLog.create.mock.calls[0][0].data.status).toBe(result.toUpperCase());
});
