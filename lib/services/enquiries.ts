import "server-only";
import type { EnquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { startOfIstWeek } from "@/lib/work";
import { enquiryConfirmation, enquiryToVk, type EnquiryEmailData } from "@/lib/emails/templates";
import { ENQUIRY_TYPES, type EnquiryInput } from "@/lib/validation/enquiry";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { nextNumber } from "./counter";
import { adminNotifyEmails, sendEmail } from "./mailer";

export async function createEnquiry(input: EnquiryInput, origin: string) {
  const product = input.productSlug
    ? await prisma.product.findUnique({
        where: { slug: input.productSlug },
        select: { id: true, name: true },
      })
    : null;

  const enquiry = await prisma.$transaction(async (tx) => {
    const refNo = await nextNumber(tx, "enquiry");
    const row = await tx.enquiry.create({
      data: {
        refNo,
        type: input.type,
        name: input.name,
        phone: input.phone,
        email: input.email,
        city: input.city,
        productId: product?.id ?? null,
        productName: product?.name ?? input.productName,
        quantity: input.quantity,
        message: input.message,
        whatsappOptIn: input.whatsappOptIn,
        sourcePage: input.sourcePage,
      },
    });
    await recordAudit(
      { actorType: "PUBLIC", entity: "enquiry", entityId: row.id, action: "created" },
      tx,
    );
    return row;
  });

  const data: EnquiryEmailData = {
    refNo: enquiry.refNo,
    typeLabel: ENQUIRY_TYPES[enquiry.type],
    name: enquiry.name,
    phone: enquiry.phone,
    email: enquiry.email,
    city: enquiry.city,
    productName: enquiry.productName,
    quantity: enquiry.quantity,
    message: enquiry.message,
    whatsappOptIn: enquiry.whatsappOptIn,
    adminUrl: `${origin}/admin/enquiries/${enquiry.refNo}`,
  };
  const related = { type: "enquiry", id: enquiry.id };
  await Promise.all([
    afterCommit("enquiry notification to staff", async () =>
      sendEmail({
        to: await adminNotifyEmails(),
        email: enquiryToVk(data),
        template: "enquiry-to-vk",
        related,
      }),
    ),
    afterCommit("enquiry confirmation", () =>
      sendEmail({
        to: enquiry.email,
        email: enquiryConfirmation(data),
        template: "enquiry-confirmation",
        related,
      }),
    ),
  ]);

  return enquiry;
}

export const ENQUIRY_PAGE_SIZE = 20;

export type EnquiryRange = "30d" | "week";

function enquirySince(range?: EnquiryRange, now = new Date()): Prisma.EnquiryWhereInput {
  if (!range) return {};
  if (range === "30d") return { createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } };
  return { createdAt: { gte: startOfIstWeek(now) } };
}

export async function listEnquiries({
  status,
  q,
  range,
  page = 1,
}: {
  status?: EnquiryStatus;
  q?: string;
  range?: EnquiryRange;
  page?: number;
}) {
  const search: Prisma.EnquiryWhereInput = { AND: [enquirySearch(q), enquirySince(range)] };
  const where: Prisma.EnquiryWhereInput = { AND: [search, status ? { status } : {}] };
  const [total, items, counts] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (Math.max(1, page) - 1) * ENQUIRY_PAGE_SIZE,
      take: ENQUIRY_PAGE_SIZE,
    }),
    prisma.enquiry.groupBy({ by: ["status"], where: search, _count: true }),
  ]);
  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<
    Record<EnquiryStatus, number>
  >;
  return { items, total, pageCount: Math.max(1, Math.ceil(total / ENQUIRY_PAGE_SIZE)), byStatus };
}

export function exportEnquiries({
  status,
  q,
  range,
}: {
  status?: EnquiryStatus;
  q?: string;
  range?: EnquiryRange;
}) {
  return prisma.enquiry.findMany({
    where: { AND: [enquirySearch(q), enquirySince(range), status ? { status } : {}] },
    orderBy: { createdAt: "desc" },
  });
}

function enquirySearch(q?: string): Prisma.EnquiryWhereInput {
  const query = q?.trim();
  const digits = query?.replace(/\D/g, "");
  return {
    ...(query
      ? {
          OR: [
            { refNo: { contains: query, mode: "insensitive" } },
            { name: { contains: query, mode: "insensitive" } },
            { productName: { contains: query, mode: "insensitive" } },
            { message: { contains: query, mode: "insensitive" } },
            ...(digits && digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
          ],
        }
      : {}),
  };
}

export async function getEnquiry(refNo: string) {
  return prisma.enquiry.findUnique({
    where: { refNo },
    include: {
      product: { select: { slug: true, name: true } },
      handledBy: { select: { name: true } },
      convertedOrder: { select: { orderNo: true } },
    },
  });
}

export async function getEnquiryActivity(id: string) {
  return prisma.auditLog.findMany({
    where: { entity: "enquiry", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export async function updateEnquiry(
  id: string,
  input: { status: EnquiryStatus; adminNote: string | null },
  actorId: string,
) {
  const before = await prisma.enquiry.findUniqueOrThrow({
    where: { id },
    select: { status: true, adminNote: true },
  });
  await prisma.$transaction(async (tx) => {
    await tx.enquiry.update({
      where: { id },
      data: {
        status: input.status,
        adminNote: input.adminNote,
        handledById: actorId,
        repliedAt:
          input.status === "REPLIED" && before.status !== "REPLIED" ? new Date() : undefined,
      },
    });
    await recordAudit(
      {
        actorType: "STAFF",
        actorId,
        entity: "enquiry",
        entityId: id,
        action: "updated",
        before,
        after: input,
      },
      tx,
    );
  });
}

export async function countNewEnquiries() {
  return prisma.enquiry.count({ where: { status: "NEW" } });
}
