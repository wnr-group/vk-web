import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { linkRequestToVk, trackingLinkEmail } from "@/lib/emails/templates";
import { phonesMatch } from "@/lib/orders";
import { newTrackingToken } from "@/lib/token";
import { recordAudit } from "./audit";
import { adminNotifyEmails, sendEmail } from "./mailer";
import {
  activeLinkUrl,
  auditActor,
  eventData,
  loadForUpdate,
  OrderActionError,
  type OrderActor,
} from "./order-shared";

export async function getSubmittedOrder(token: string) {
  const link = await prisma.trackingLink.findUnique({
    where: { token },
    include: {
      order: {
        include: {
          items: { orderBy: { sortOrder: "asc" } },
          attachments: { select: { fileName: true }, orderBy: { createdAt: "asc" } },
        },
      },
    },
  });
  if (!link || !link.isActive) return null;
  return link.order;
}

export async function setTrackingLinkActive(orderId: string, active: boolean, actor: OrderActor) {
  const order = await loadForUpdate(orderId);
  const link = order.trackingLinks[0];
  if (!link) throw new OrderActionError("This order has no tracking link yet. Regenerate one.");
  if (link.isActive === active) return;
  await prisma.$transaction(async (tx) => {
    await tx.trackingLink.update({
      where: { id: link.id },
      data: { isActive: active, revokedAt: active ? null : new Date() },
    });
    await tx.orderEvent.create({
      data: eventData(
        order.id,
        active ? "LINK_ENABLED" : "LINK_DISABLED",
        active ? "Private link switched on" : "Private link switched off",
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "order",
        entityId: order.id,
        action: active ? "link-enabled" : "link-disabled",
        before: { linkId: link.id, isActive: link.isActive },
        after: { linkId: link.id, isActive: active },
      },
      tx,
    );
  });
}

export async function regenerateTrackingLink(orderId: string, actor: OrderActor) {
  const order = await loadForUpdate(orderId);
  const token = newTrackingToken();
  await prisma.$transaction(async (tx) => {
    await tx.trackingLink.updateMany({
      where: { orderId: order.id, isActive: true },
      data: { isActive: false, revokedAt: new Date() },
    });
    const link = await tx.trackingLink.create({ data: { orderId: order.id, token } });
    await tx.orderEvent.create({
      data: eventData(
        order.id,
        "LINK_REGENERATED",
        "New private link created; the old link stopped working",
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "order",
        entityId: order.id,
        action: "link-regenerated",
        after: { linkId: link.id },
      },
      tx,
    );
  });
  return token;
}

export async function emailTrackingLink(orderId: string, actor: OrderActor, origin: string) {
  const order = await loadForUpdate(orderId);
  if (!order.contactEmail)
    throw new OrderActionError("This order has no email address. Send the link on WhatsApp.");
  const url = activeLinkUrl(order, origin);
  if (!url) throw new OrderActionError("The private link is switched off. Switch it on first.");
  await sendEmail({
    to: order.contactEmail,
    email: trackingLinkEmail({
      orderNo: order.orderNo,
      name: order.contactName,
      title: order.title,
      trackingUrl: url,
    }),
    template: "tracking-link",
    related: { type: "order", id: order.id },
  });
  await prisma.$transaction(async (tx) => {
    await tx.orderEvent.create({
      data: eventData(
        order.id,
        "LINK_SENT",
        `Private link emailed to ${order.contactEmail}`,
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "order",
        entityId: order.id,
        action: "link-emailed",
        after: { to: order.contactEmail },
      },
      tx,
    );
  });
}

export async function requestTrackingLink(orderNo: string, phone: string, origin: string) {
  const order = await prisma.order.findUnique({
    where: { orderNo },
    include: { trackingLinks: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order || !phonesMatch(order.contactPhone, phone)) return;
  const url = activeLinkUrl(order, origin);
  const related = { type: "order", id: order.id };
  if (url && order.contactEmail) {
    await sendEmail({
      to: order.contactEmail,
      email: trackingLinkEmail({
        orderNo: order.orderNo,
        name: order.contactName,
        title: order.title,
        trackingUrl: url,
      }),
      template: "tracking-link-resend",
      related,
    });
  } else {
    await sendEmail({
      to: await adminNotifyEmails(),
      email: linkRequestToVk({
        orderNo: order.orderNo,
        name: order.contactName,
        phone: order.contactPhone,
        adminUrl: `${origin}/admin/orders/${order.orderNo}`,
      }),
      template: "link-request-to-vk",
      related,
    });
  }
  await prisma.orderEvent.create({
    data: eventData(
      order.id,
      "LINK_REQUESTED",
      url && order.contactEmail
        ? "Customer asked for the link again; emailed automatically"
        : "Customer asked for the link again; please send it on WhatsApp",
      { type: "PUBLIC", name: order.contactName },
    ),
  });
}

export async function getTrackingView(token: string, countOpen: boolean) {
  const link = await prisma.trackingLink.findUnique({
    where: { token },
    select: { id: true, isActive: true, orderId: true, order: { select: { paymentStatus: true } } },
  });
  if (!link || !link.isActive) return null;
  if (link.order.paymentStatus === "PENDING" || link.order.paymentStatus === "FAILED") return null;
  const [order] = await Promise.all([
    prisma.order.findUnique({
      where: { id: link.orderId },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        notes: { where: { visibleToCustomer: true }, orderBy: { createdAt: "desc" } },
        workItems: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: { id: true, title: true, status: true },
        },
        events: {
          where: { type: { in: ["CREATED", "STATUS_CHANGED", "REOPENED", "CANCELLED"] } },
          orderBy: { createdAt: "asc" },
          select: { type: true, toStatus: true, createdAt: true },
        },
      },
    }),
    countOpen
      ? prisma.trackingLink.update({
          where: { id: link.id },
          data: { openCount: { increment: 1 }, lastOpenedAt: new Date() },
        })
      : null,
  ]);
  return order;
}

export async function getDemoTrackingToken() {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const row = await prisma.setting.findUnique({ where: { key: "track.demo" } });
  const token = (row?.value as { token?: unknown } | null)?.token;
  return typeof token === "string" ? token : null;
}
