import "server-only";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { orderStatusUpdate } from "@/lib/emails/templates";
import { formatRupees } from "@/lib/format";
import {
  checkStatusChange,
  joinParts,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
} from "@/lib/orders";
import { afterCommit } from "./after-commit";
import { recordAudit } from "./audit";
import { reserveAgain, restock } from "./shop";
import { sendEmail } from "./mailer";
import { verifyOrderFiles } from "./order-files";
import {
  activeLinkUrl,
  auditActor,
  createAttachments,
  eventData,
  loadForUpdate,
  OrderActionError,
  type OrderActor,
} from "./order-shared";

export async function changeOrderStatus(
  orderId: string,
  to: OrderStatus,
  notify: boolean,
  actor: OrderActor,
  origin: string,
) {
  const order = await loadForUpdate(orderId);
  const check = checkStatusChange(order.status, to, order.paymentStatus);
  if (!check.ok) throw new OrderActionError(check.reason);
  const now = new Date();
  const willEmail = notify && Boolean(order.contactEmail);
  const beforeShipping = !["SHIPPED", "DELIVERED"].includes(to);
  const statusEvent = await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
      data: {
        status: to,
        statusChangedAt: now,
        shippedAt: to === "SHIPPED" && !order.shippedAt ? now : beforeShipping ? null : undefined,
        deliveredAt:
          to === "DELIVERED" && !order.deliveredAt ? now : to !== "DELIVERED" ? null : undefined,
      },
    });
    if (changed.count === 0)
      throw new OrderActionError("Someone else just changed this order. Refresh and try again.");
    const event = await tx.orderEvent.create({
      data: eventData(
        order.id,
        "STATUS_CHANGED",
        `Status changed to ${ORDER_STATUS_LABELS[to]}`,
        actor,
        { fromStatus: order.status, toStatus: to },
      ),
    });
    await recordAudit(
      {
        actorType: actor.type,
        actorId: actor.id,
        entity: "order",
        entityId: order.id,
        action: "status",
        before: { status: order.status },
        after: { status: to },
      },
      tx,
    );
    return event;
  });
  let emailed = false;
  if (willEmail) {
    await afterCommit("order status email", async () => {
      emailed = await sendEmail({
        to: order.contactEmail,
        email: orderStatusUpdate({
          orderNo: order.orderNo,
          name: order.contactName,
          title: order.title,
          statusLabel: ORDER_STATUS_LABELS[to],
          statusDescription: ORDER_STATUS_DESCRIPTIONS[to],
          note:
            to === "SHIPPED" && order.courierName
              ? `Courier: ${order.courierName}${order.trackingNumber ? ` · Tracking no. ${order.trackingNumber}` : ""}`
              : null,
          trackingUrl: activeLinkUrl(order, origin),
        }),
        template: "order-status",
        related: { type: "order", id: order.id },
      });
      if (emailed)
        await prisma.orderEvent.update({
          where: { id: statusEvent.id },
          data: { notifiedCustomer: true },
        });
    });
  }
  return { emailed };
}

export async function cancelOrder(
  orderId: string,
  reason: string,
  notify: boolean,
  actor: OrderActor,
  origin: string,
) {
  const order = await loadForUpdate(orderId);
  if (order.status === "CANCELLED") throw new OrderActionError("This order is already cancelled.");
  if (order.status === "DELIVERED")
    throw new OrderActionError("A delivered order can't be cancelled.");
  if (order.paymentStatus === "PAID")
    throw new OrderActionError(
      "This order was paid online. Refund the customer and mark the payment refunded first.",
    );
  const willEmail = notify && Boolean(order.contactEmail);
  const unpaidCheckout = order.paymentStatus === "PENDING";
  const statusEvent = await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
      data: {
        status: "CANCELLED",
        statusChangedAt: new Date(),
        cancelledAt: new Date(),
        cancelReason: reason,
        ...(unpaidCheckout ? { paymentStatus: "FAILED" as const, holdExpiresAt: null } : {}),
      },
    });
    if (changed.count === 0)
      throw new OrderActionError("Someone else just changed this order. Refresh and try again.");
    if (unpaidCheckout) {
      await restock(tx, order.id);
      await tx.payment.updateMany({
        where: { orderId: order.id, status: "CREATED" },
        data: { status: "FAILED", failureReason: `Cancelled by VK: ${reason}` },
      });
    }
    const event = await tx.orderEvent.create({
      data: eventData(order.id, "CANCELLED", `Order cancelled: ${reason}`, actor, {
        fromStatus: order.status,
        toStatus: "CANCELLED",
      }),
    });
    await recordAudit(
      {
        actorType: actor.type,
        actorId: actor.id,
        entity: "order",
        entityId: order.id,
        action: "cancelled",
        before: { status: order.status },
        after: { reason },
      },
      tx,
    );
    return event;
  });
  let emailed = false;
  if (willEmail) {
    await afterCommit("order status email", async () => {
      emailed = await sendEmail({
        to: order.contactEmail,
        email: orderStatusUpdate({
          orderNo: order.orderNo,
          name: order.contactName,
          title: order.title,
          statusLabel: "Cancelled",
          statusDescription: ORDER_STATUS_DESCRIPTIONS.CANCELLED,
          note: reason,
          trackingUrl: activeLinkUrl(order, origin),
        }),
        template: "order-status",
        related: { type: "order", id: order.id },
      });
      if (emailed)
        await prisma.orderEvent.update({
          where: { id: statusEvent.id },
          data: { notifiedCustomer: true },
        });
    });
  }
  return { emailed };
}

export async function reopenOrder(orderId: string, actor: OrderActor) {
  const order = await loadForUpdate(orderId);
  if (order.status !== "CANCELLED")
    throw new OrderActionError("Only cancelled orders can be reopened.");
  if (order.paymentStatus === "FAILED" || order.paymentStatus === "REFUNDED")
    throw new OrderActionError(
      "This online order was never paid or was refunded, so its stock was released. Ask the customer to order again.",
    );
  const cancelled = await prisma.orderEvent.findFirst({
    where: { orderId, type: "CANCELLED" },
    orderBy: { createdAt: "desc" },
  });
  const to =
    cancelled?.fromStatus && cancelled.fromStatus !== "CANCELLED"
      ? cancelled.fromStatus
      : "RECEIVED";
  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: order.id, status: "CANCELLED", paymentStatus: order.paymentStatus },
      data: { status: to, statusChangedAt: new Date(), cancelledAt: null, cancelReason: null },
    });
    if (changed.count === 0)
      throw new OrderActionError("Someone else just changed this order. Refresh and try again.");
    if (order.paymentStatus === "PAID" && !(await reserveAgain(tx, order.id)))
      throw new OrderActionError("The items are unavailable. Restock or refund this order.");
    await tx.orderEvent.create({
      data: eventData(order.id, "REOPENED", `Order reopened at ${ORDER_STATUS_LABELS[to]}`, actor, {
        fromStatus: "CANCELLED",
        toStatus: to,
      }),
    });
    await recordAudit(
      {
        actorType: actor.type,
        actorId: actor.id,
        entity: "order",
        entityId: order.id,
        action: "reopened",
        after: { status: to },
      },
      tx,
    );
  });
}

export async function updateOrderPricing(
  orderId: string,
  input: {
    quotedPrice: number | null;
    advanceReceived: number | null;
    promisedReadyDate: Date | null;
  },
  actor: OrderActor,
) {
  const order = await loadForUpdate(orderId);
  const advance = input.advanceReceived ?? 0;
  if (order.paymentStatus !== "NOT_ONLINE" || order.kind === "WHOLESALE")
    throw new OrderActionError("This order's price is set by checkout or its wholesale quote.");
  if (input.quotedPrice == null && order.subtotal > 0 && advance > order.subtotal)
    throw new OrderActionError("Advance can't be more than the order price.");
  const changes = [
    order.quotedPrice !== input.quotedPrice
      ? `quoted ${input.quotedPrice == null ? "cleared" : formatRupees(input.quotedPrice)}`
      : null,
    order.advanceReceived !== advance ? `advance ${formatRupees(advance)}` : null,
    (order.promisedReadyDate?.getTime() ?? null) !== (input.promisedReadyDate?.getTime() ?? null)
      ? `ready date ${input.promisedReadyDate ? input.promisedReadyDate.toISOString().slice(0, 10) : "cleared"}`
      : null,
  ].filter(Boolean);
  if (!changes.length) return false;
  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        quotedPrice: input.quotedPrice,
        advanceReceived: advance,
        total: input.quotedPrice ?? order.subtotal,
        promisedReadyDate: input.promisedReadyDate,
      },
    });
    await tx.orderEvent.create({
      data: eventData(order.id, "PRICING_UPDATED", `Price updated: ${changes.join(", ")}`, actor),
    });
    await recordAudit(
      {
        actorType: actor.type,
        actorId: actor.id,
        entity: "order",
        entityId: order.id,
        action: "pricing",
        before: {
          quotedPrice: order.quotedPrice,
          advanceReceived: order.advanceReceived,
          promisedReadyDate: order.promisedReadyDate?.toISOString().slice(0, 10) ?? null,
        },
        after: {
          quotedPrice: input.quotedPrice,
          advanceReceived: advance,
          promisedReadyDate: input.promisedReadyDate?.toISOString().slice(0, 10) ?? null,
        },
      },
      tx,
    );
  });
  return true;
}

export async function updateShipment(
  orderId: string,
  input: { courierName: string | null; trackingNumber: string | null },
  actor: OrderActor,
) {
  const order = await loadForUpdate(orderId);
  if (order.courierName === input.courierName && order.trackingNumber === input.trackingNumber)
    return false;
  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: input });
    await tx.orderEvent.create({
      data: eventData(
        order.id,
        "SHIPMENT_UPDATED",
        `Shipment: ${joinParts(input.courierName, input.trackingNumber ? `tracking no. ${input.trackingNumber}` : null) ?? "cleared"}`,
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "order",
        entityId: order.id,
        action: "shipment",
        before: { courierName: order.courierName, trackingNumber: order.trackingNumber },
        after: input,
      },
      tx,
    );
  });
  return true;
}

export async function addOrderNote(
  orderId: string,
  input: { body: string; visibleToCustomer: boolean; sendOnWhatsapp: boolean },
  actor: OrderActor,
) {
  const order = await loadForUpdate(orderId);
  await prisma.$transaction(async (tx) => {
    const note = await tx.orderNote.create({
      data: {
        orderId: order.id,
        body: input.body,
        visibleToCustomer: input.visibleToCustomer,
        sentOnWhatsapp: input.sendOnWhatsapp,
        authorId: actor.id ?? null,
        authorName: actor.name ?? "VK",
      },
    });
    await tx.orderEvent.create({
      data: eventData(
        order.id,
        "NOTE_ADDED",
        input.visibleToCustomer ? "Note added (shown to customer)" : "Internal note added",
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "order",
        entityId: order.id,
        action: "note",
        after: { noteId: note.id, ...input },
      },
      tx,
    );
  });
  return order;
}

export async function addOrderFiles(
  orderId: string,
  files: { key: string; name: string }[],
  actor: OrderActor,
) {
  const order = await loadForUpdate(orderId);
  const verified = await verifyOrderFiles(files);
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`;
    const existing = await tx.attachment.count({ where: { orderId } });
    if (existing + verified.length > 20)
      throw new OrderActionError("An order can have up to 20 files.");
    await createAttachments(tx, order.id, verified, actor);
    await tx.orderEvent.create({
      data: eventData(
        order.id,
        "FILE_ADDED",
        `${verified.length} file${verified.length === 1 ? "" : "s"} added`,
        actor,
      ),
    });
    await recordAudit(
      {
        ...auditActor(actor),
        entity: "order",
        entityId: order.id,
        action: "files",
        after: { files: verified.map((f) => f.fileName) },
      },
      tx,
    );
  });
}
