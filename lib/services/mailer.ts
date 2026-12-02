import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { prisma } from "@/lib/db";
import type { Email } from "@/lib/emails/layout";
import { site } from "@/lib/site";

let transporter: Transporter | null | undefined;

function getTransporter() {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) {
    transporter = null;
    return transporter;
  }
  const user = process.env.SMTP_USER;
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: user ? { user, pass: process.env.SMTP_PASSWORD ?? "" } : undefined,
  });
  return transporter;
}

function fromAddress() {
  const email = process.env.SMTP_FROM_EMAIL ?? "no-reply@laxmiwoodcurving.local";
  const name = process.env.SMTP_FROM_NAME ?? site.brand;
  return `"${name}" <${email}>`;
}

export async function adminNotifyEmails(): Promise<string[]> {
  const row = await prisma.setting.findUnique({ where: { key: "notifications" } });
  const emails = (row?.value as { emails?: unknown } | null)?.emails;
  if (Array.isArray(emails) && emails.length)
    return emails.filter((e): e is string => typeof e === "string" && e.includes("@"));
  return process.env.ADMIN_NOTIFY_EMAIL ? [process.env.ADMIN_NOTIFY_EMAIL] : [];
}

export type SendEmailInput = {
  to: string | string[] | null | undefined;
  email: Email;
  template: string;
  related?: { type: string; id: string };
};

export const NO_ADMIN_RECIPIENT = "VK admin (no address set)";

export async function sendEmail({ to, email, template, related }: SendEmailInput) {
  if (Array.isArray(to)) {
    if (to.length === 0) {
      await prisma.notificationLog.create({
        data: {
          channel: "EMAIL",
          to: NO_ADMIN_RECIPIENT,
          template,
          subject: email.subject,
          relatedType: related?.type,
          relatedId: related?.id,
          status: "SKIPPED",
          error: "No admin email set. Add one in Settings → Notifications.",
          bodyHtml: email.html,
          bodyText: email.text,
        },
      });
      return;
    }
    await Promise.all(to.map((address) => sendEmail({ to: address, email, template, related })));
    return;
  }
  if (!to) return;
  const base = {
    channel: "EMAIL" as const,
    to,
    template,
    subject: email.subject,
    relatedType: related?.type,
    relatedId: related?.id,
  };
  const transport = getTransporter();
  if (!transport) {
    await prisma.notificationLog.create({
      data: {
        ...base,
        status: "SKIPPED",
        error: "SMTP_HOST not configured",
        bodyHtml: email.html,
        bodyText: email.text,
      },
    });
    return;
  }
  try {
    await transport.sendMail({
      from: fromAddress(),
      to,
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    await prisma.notificationLog.create({ data: { ...base, status: "SENT" } });
  } catch (error) {
    await prisma.notificationLog.create({
      data: {
        ...base,
        status: "FAILED",
        error: error instanceof Error ? error.message.slice(0, 500) : "Unknown error",
        bodyHtml: email.html,
        bodyText: email.text,
      },
    });
  }
}

export async function resendNotification(id: string) {
  const log = await prisma.notificationLog.findUnique({ where: { id } });
  if (!log || log.channel !== "EMAIL") return { ok: false as const, message: "Unknown message." };
  if (log.status === "SENT") return { ok: false as const, message: "This email was already sent." };
  if (!log.bodyHtml || !log.subject)
    return {
      ok: false as const,
      message: "This email can't be re-sent — its content wasn't kept.",
    };
  await sendEmail({
    to: log.to === NO_ADMIN_RECIPIENT ? await adminNotifyEmails() : log.to,
    email: { subject: log.subject, html: log.bodyHtml, text: log.bodyText ?? "" },
    template: log.template,
    related:
      log.relatedType && log.relatedId ? { type: log.relatedType, id: log.relatedId } : undefined,
  });
  await prisma.notificationLog.update({ where: { id }, data: { resentAt: new Date() } });
  return { ok: true as const };
}

export const NOTIFICATION_PAGE_SIZE = 50;

export async function listNotifications({
  status,
  q,
  page = 1,
}: {
  status?: "SENT" | "FAILED" | "SKIPPED";
  q?: string;
  page?: number;
}) {
  const search = q
    ? {
        OR: [
          { to: { contains: q, mode: "insensitive" as const } },
          { subject: { contains: q, mode: "insensitive" as const } },
          { template: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};
  const where = { AND: [search, status ? { status } : {}] };
  const [total, items, grouped] = await Promise.all([
    prisma.notificationLog.count({ where }),
    prisma.notificationLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (Math.max(1, page) - 1) * NOTIFICATION_PAGE_SIZE,
      take: NOTIFICATION_PAGE_SIZE,
      select: {
        id: true,
        to: true,
        template: true,
        subject: true,
        status: true,
        error: true,
        relatedType: true,
        relatedId: true,
        resentAt: true,
        createdAt: true,
        bodyHtml: true,
      },
    }),
    prisma.notificationLog.groupBy({ by: ["status"], where: search, _count: true }),
  ]);
  return {
    items: items.map(({ bodyHtml, ...rest }) => ({ ...rest, canResend: Boolean(bodyHtml) })),
    total,
    pageCount: Math.max(1, Math.ceil(total / NOTIFICATION_PAGE_SIZE)),
    byStatus: Object.fromEntries(grouped.map((g) => [g.status, g._count])) as Partial<
      Record<"SENT" | "FAILED" | "SKIPPED", number>
    >,
  };
}
