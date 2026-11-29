import "server-only";
import type { ActorType, OrderEventType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { VerifiedFile } from "./order-files";

export type OrderActor = { type: ActorType; id?: string | null; name?: string | null };

export class OrderActionError extends Error {}

export function auditActor(actor: OrderActor) {
  return { actorType: actor.type, actorId: actor.id ?? null, actorName: actor.name ?? null };
}

export function trackingUrl(origin: string, token: string) {
  return `${origin}/t/${token}`;
}

export function eventData(
  orderId: string,
  type: OrderEventType,
  message: string,
  actor: OrderActor,
  extra: Partial<Prisma.OrderEventUncheckedCreateInput> = {},
) {
  return {
    orderId,
    type,
    message,
    actorType: actor.type,
    actorId: actor.id ?? null,
    actorName: actor.name ?? null,
    ...extra,
  };
}

export async function createAttachments(
  tx: Prisma.TransactionClient,
  orderId: string,
  files: VerifiedFile[],
  actor: OrderActor,
) {
  if (!files.length) return;
  await tx.attachment.createMany({
    data: files.map((f) => ({
      ...f,
      orderId,
      uploadedByType: actor.type,
      uploadedById: actor.id ?? null,
    })),
  });
}

export async function loadForUpdate(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { trackingLinks: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order) throw new OrderActionError("This order no longer exists.");
  return order;
}

export function activeLinkUrl(
  order: { trackingLinks: { token: string; isActive: boolean }[] },
  origin: string,
) {
  const link = order.trackingLinks[0];
  return link?.isActive ? trackingUrl(origin, link.token) : null;
}

export async function upsertCustomer(
  tx: Prisma.TransactionClient,
  data: {
    name: string;
    phone: string;
    email: string | null;
    city: string | null;
    pin: string | null;
  },
  trusted: boolean,
) {
  const existing = await tx.customer.findUnique({ where: { phone: data.phone } });
  if (!existing) return tx.customer.create({ data });
  if (trusted) {
    return tx.customer.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        email: data.email ?? existing.email,
        city: data.city ?? existing.city,
        pin: data.pin ?? existing.pin,
      },
    });
  }
  return tx.customer.update({
    where: { id: existing.id },
    data: {
      email: existing.email ?? data.email,
      city: existing.city ?? data.city,
      pin: existing.pin ?? data.pin,
    },
  });
}
