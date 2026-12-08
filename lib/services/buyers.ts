import "server-only";
import { Prisma, type BuyerStatus } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { CLEARED_LOCK, FAILED_ATTEMPT, isLocked, lockData, shouldLock } from "@/lib/auth/lockout";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";
import {
  buyerApplicationReceived,
  buyerApplicationToVk,
  buyerApproved,
  buyerNotApproved,
  buyerPasswordReset,
} from "@/lib/emails/wholesale";
import { normalizeIndianMobile } from "@/lib/phone";
import type { BuyerRegisterInput } from "@/lib/validation/wholesale";
import { BUSINESS_TYPE_LABELS, loginBlockFor, type BuyerLoginBlock } from "@/lib/wholesale";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { adminNotifyEmails, sendEmail } from "./mailer";
import { consumeResetToken, issueResetToken } from "./password-reset";
import { getSiteSettings } from "./settings";

export class BuyerConflictError extends Error {
  constructor(
    public field: "email" | "mobile",
    message: string,
  ) {
    super(message);
  }
}

export class BuyerActionError extends Error {}

const ACTIVE_WINDOW_MS = 60 * 60 * 1000;

async function interestNames(slugs: string[]) {
  if (slugs.length === 0) return "";
  const rows = await prisma.category.findMany({
    where: { slug: { in: slugs } },
    select: { name: true },
    orderBy: { sortOrder: "asc" },
  });
  return rows.map((r) => r.name).join(", ");
}

export async function listInterestOptions() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  return prisma.category.findMany({
    where: {
      isActive: true,
      products: { some: { inWholesale: true, status: "PUBLISHED", archivedAt: null } },
    },
    select: { slug: true, name: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function registerBuyer(input: BuyerRegisterInput, origin: string) {
  const existing = await prisma.wholesaleBuyer.findFirst({
    where: { OR: [{ email: input.email }, { mobile: input.mobile }] },
    select: { email: true, mobile: true },
  });
  if (existing?.email === input.email)
    throw new BuyerConflictError(
      "email",
      "An account with this email already exists. Log in instead.",
    );
  if (existing?.mobile === input.mobile)
    throw new BuyerConflictError(
      "mobile",
      "An account with this mobile already exists. Log in instead.",
    );

  const passwordHash = await hashPassword(input.password);
  const buyer = await prisma
    .$transaction(async (tx) => {
      const created = await tx.wholesaleBuyer.create({
        data: {
          businessName: input.businessName,
          businessType: input.businessType,
          gstin: input.gstin,
          cityState: input.cityState,
          address: input.address,
          interests: input.interests,
          contactName: input.contactName,
          mobile: input.mobile,
          email: input.email,
          passwordHash,
          note: input.note,
          termsAcceptedAt: new Date(),
        },
      });
      await recordAudit(
        {
          actorType: "BUYER",
          actorId: created.id,
          actorName: created.contactName,
          entity: "buyer",
          entityId: created.id,
          action: "registered",
          after: {
            businessName: created.businessName,
            businessType: created.businessType,
            cityState: created.cityState,
            email: created.email,
            mobile: created.mobile,
            interests: created.interests,
          },
        },
        tx,
      );
      return created;
    })
    .catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const field = String(error.meta?.target ?? "").includes("mobile") ? "mobile" : "email";
        throw new BuyerConflictError(
          field,
          `An account with this ${field === "mobile" ? "mobile" : "email"} already exists. Log in instead.`,
        );
      }
      throw error;
    });

  await afterCommit("buyer application emails", async () => {
    const data = {
      businessName: buyer.businessName,
      businessType: BUSINESS_TYPE_LABELS[buyer.businessType],
      contactName: buyer.contactName,
      mobile: buyer.mobile,
      email: buyer.email,
      cityState: buyer.cityState,
      gstin: buyer.gstin,
      interests: await interestNames(buyer.interests),
      note: buyer.note,
    };
    await Promise.all([
      sendEmail({
        to: buyer.email,
        email: buyerApplicationReceived(data),
        template: "buyer-application-received",
        related: { type: "buyer", id: buyer.id },
      }),
      sendEmail({
        to: await adminNotifyEmails(),
        email: buyerApplicationToVk({ ...data, adminUrl: `${origin}/admin/buyers` }),
        template: "buyer-application-to-vk",
        related: { type: "buyer", id: buyer.id },
      }),
    ]);
  });
  return buyer;
}

function findByIdentifier(identifier: string) {
  const value = identifier.trim();
  if (value.includes("@"))
    return prisma.wholesaleBuyer.findUnique({ where: { email: value.toLowerCase() } });
  const mobile = normalizeIndianMobile(value);
  return mobile ? prisma.wholesaleBuyer.findUnique({ where: { mobile } }) : null;
}

export type BuyerLoginResult =
  | { ok: true; buyer: { id: string; sessionVersion: number } }
  | { ok: false; reason: "invalid" | "locked" | BuyerLoginBlock };

export async function authenticateBuyer(
  identifier: string,
  password: string,
): Promise<BuyerLoginResult> {
  const buyer = await findByIdentifier(identifier);
  if (isLocked(buyer?.lockedUntil)) {
    await verifyPassword(password, null);
    return { ok: false, reason: "locked" };
  }
  const valid = await verifyPassword(password, buyer?.passwordHash);
  if (!buyer || !valid) {
    if (buyer) {
      const { failedLoginCount } = await prisma.wholesaleBuyer.update({
        where: { id: buyer.id },
        data: FAILED_ATTEMPT,
        select: { failedLoginCount: true },
      });
      if (shouldLock(failedLoginCount)) {
        await prisma.wholesaleBuyer.update({ where: { id: buyer.id }, data: lockData() });
        await recordAudit({
          actorType: "SYSTEM",
          entity: "buyer",
          entityId: buyer.id,
          action: "locked",
        });
        return { ok: false, reason: "locked" };
      }
    }
    return { ok: false, reason: "invalid" };
  }
  const block = loginBlockFor(buyer.status);
  if (block) return { ok: false, reason: block };
  await prisma.wholesaleBuyer.update({
    where: { id: buyer.id },
    data: { ...CLEARED_LOCK, lastActiveAt: new Date() },
  });
  await recordAudit({
    actorType: "BUYER",
    actorId: buyer.id,
    entity: "buyer",
    entityId: buyer.id,
    action: "login",
  });
  return { ok: true, buyer: { id: buyer.id, sessionVersion: buyer.sessionVersion } };
}

export async function getBuyerById(id: string) {
  return prisma.wholesaleBuyer.findUnique({
    where: { id },
    select: {
      id: true,
      businessName: true,
      businessType: true,
      contactName: true,
      email: true,
      mobile: true,
      cityState: true,
      gstin: true,
      status: true,
      sessionVersion: true,
      lastActiveAt: true,
      createdAt: true,
    },
  });
}

export async function touchBuyer(id: string, lastActiveAt: Date | null) {
  if (lastActiveAt && Date.now() - lastActiveAt.getTime() < ACTIVE_WINDOW_MS) return;
  await prisma.wholesaleBuyer.update({ where: { id }, data: { lastActiveAt: new Date() } });
}

export type BuyerFilters = { q?: string; status?: BuyerStatus };

export async function listBuyers({ q, status }: BuyerFilters, scope: "list" | "export" = "list") {
  const search: Prisma.WholesaleBuyerWhereInput = q
    ? {
        OR: [
          { businessName: { contains: q, mode: "insensitive" } },
          { contactName: { contains: q, mode: "insensitive" } },
          { email: { contains: q.toLowerCase() } },
          { mobile: { contains: q.replace(/\D/g, "") || q } },
          { cityState: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const tableWhere: Prisma.WholesaleBuyerWhereInput = {
    AND: [search, status ? { status } : { status: { not: "PENDING" } }],
  };
  const [pending, rows, counts] = await Promise.all([
    prisma.wholesaleBuyer.findMany({
      where: { ...search, status: "PENDING" },
      orderBy: { createdAt: "asc" },
    }),
    prisma.wholesaleBuyer.findMany({
      where: tableWhere,
      orderBy: [{ lastActiveAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      take: scope === "export" ? undefined : 200,
    }),
    prisma.wholesaleBuyer.groupBy({ by: ["status"], where: search, _count: true }),
  ]);
  const ids = [...pending, ...rows].map((b) => b.id);
  const quoteCounts = ids.length
    ? await prisma.quoteRequest.groupBy({
        by: ["buyerId", "status"],
        where: { buyerId: { in: ids }, status: { not: "DRAFT" } },
        _count: true,
      })
    : [];
  const stats = new Map<string, { quotes: number; won: number }>();
  for (const row of quoteCounts) {
    const s = stats.get(row.buyerId) ?? { quotes: 0, won: 0 };
    s.quotes += row._count;
    if (row.status === "WON") s.won += row._count;
    stats.set(row.buyerId, s);
  }
  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<
    Record<BuyerStatus, number>
  >;
  const names = new Map(
    (
      await prisma.category.findMany({
        where: { slug: { in: [...new Set(pending.flatMap((b) => b.interests))] } },
        select: { slug: true, name: true },
      })
    ).map((c) => [c.slug, c.name]),
  );
  return {
    pending: pending.map((b) => ({
      ...b,
      ...(stats.get(b.id) ?? { quotes: 0, won: 0 }),
      interestNames: b.interests.map((s) => names.get(s) ?? s),
    })),
    rows: rows.map((b) => ({ ...b, ...(stats.get(b.id) ?? { quotes: 0, won: 0 }) })),
    byStatus,
  };
}

export function countPendingBuyers() {
  return prisma.wholesaleBuyer.count({ where: { status: "PENDING" } });
}

export async function setBuyerStatus(
  id: string,
  status: Exclude<BuyerStatus, "PENDING">,
  actorId: string,
  origin: string,
) {
  const buyer = await prisma.wholesaleBuyer.findUnique({ where: { id } });
  if (!buyer) throw new BuyerActionError("This buyer no longer exists.");
  if (buyer.status === status) return buyer;
  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.wholesaleBuyer.update({
      where: { id },
      data: {
        status,
        statusChangedAt: now,
        statusChangedById: actorId,
        approvedAt: status === "APPROVED" ? (buyer.approvedAt ?? now) : undefined,
        sessionVersion: status === "APPROVED" ? undefined : { increment: 1 },
      },
    });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "buyer",
        entityId: id,
        action: "status",
        before: { status: buyer.status },
        after: { status },
      },
      tx,
    );
    return row;
  });

  await afterCommit("buyer status email", async () => {
    const related = { type: "buyer", id };
    if (status === "APPROVED") {
      await sendEmail({
        to: buyer.email,
        email: buyerApproved({
          contactName: buyer.contactName,
          businessName: buyer.businessName,
          loginUrl: `${origin}/wholesale/login`,
        }),
        template: "buyer-approved",
        related,
      });
    } else if (buyer.status === "PENDING" || buyer.status === "APPROVED") {
      const { contact } = await getSiteSettings();
      await sendEmail({
        to: buyer.email,
        email: buyerNotApproved({
          contactName: buyer.contactName,
          businessName: buyer.businessName,
          status,
          phone: contact.phoneShort,
        }),
        template: "buyer-not-approved",
        related,
      });
    }
  });
  return updated;
}

export async function requestBuyerReset(email: string, origin: string) {
  const buyer = await prisma.wholesaleBuyer.findUnique({
    where: { email },
    select: { id: true, contactName: true, email: true, status: true },
  });
  if (!buyer || buyer.status === "REJECTED") return;
  const token = await issueResetToken("BUYER", buyer.id);
  await sendEmail({
    to: buyer.email,
    email: buyerPasswordReset(
      buyer.contactName,
      `${origin}/wholesale/reset-password?token=${token}`,
    ),
    template: "buyer-password-reset",
    related: { type: "buyer", id: buyer.id },
  });
}

export async function resetBuyerPassword(token: string, next: string) {
  const passwordHash = await hashPassword(next);
  return consumeResetToken("BUYER", token, async (tx, ownerId) => {
    await tx.wholesaleBuyer.update({
      where: { id: ownerId },
      data: { passwordHash, sessionVersion: { increment: 1 }, ...CLEARED_LOCK },
    });
    await recordAudit(
      {
        actorType: "BUYER",
        actorId: ownerId,
        entity: "buyer",
        entityId: ownerId,
        action: "password-reset-by-email",
      },
      tx,
    );
  });
}
