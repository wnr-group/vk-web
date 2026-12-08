"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { checked, echo, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { siteOrigin } from "@/lib/security/request";
import { orderFileSchema } from "@/lib/validation/fields";
import { OrderFileError } from "@/lib/services/order-files";
import { OrderActionError, type OrderActor } from "@/lib/services/order-shared";
import {
  addOrderFiles,
  addOrderNote,
  cancelOrder,
  changeOrderStatus,
  reopenOrder,
  updateOrderPricing,
  updateShipment,
} from "@/lib/services/order-updates";
import { createAdminOrder } from "@/lib/services/orders";
import { markRefunded } from "@/lib/services/shop";
import {
  emailTrackingLink,
  regenerateTrackingLink,
  setTrackingLinkActive,
} from "@/lib/services/tracking-links";
import {
  adminOrderSchema,
  cancelSchema,
  noteSchema,
  pricingSchema,
  shipmentSchema,
  statusChangeSchema,
} from "@/lib/validation/order";

async function adminActor(): Promise<OrderActor> {
  const admin = await requireAdmin();
  return { type: "STAFF", id: admin.id, name: admin.name };
}

function refresh(orderNo: string) {
  revalidatePath(`/admin/orders/${orderNo}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

async function guarded<T>(run: () => Promise<FormState<T>>): Promise<FormState<T>> {
  try {
    return await run();
  } catch (error) {
    if (
      error instanceof NotAuthorisedError ||
      error instanceof OrderActionError ||
      error instanceof OrderFileError
    ) {
      return failure(error.message);
    }
    throw error;
  }
}

const NEW_ORDER_FIELDS = [
  "phone",
  "name",
  "email",
  "cityPin",
  "source",
  "category",
  "description",
  "sizeText",
  "productId",
  "polish",
  "quantity",
  "quotedPrice",
  "advanceReceived",
  "status",
  "promisedReadyDate",
  "files",
  "enquiryRef",
];

export async function createOrderAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = echo(form, NEW_ORDER_FIELDS);
  let orderNo: string | null = null;
  let share = false;
  let toWork = false;
  const result = await guarded(async () => {
    const actor = await adminActor();
    const parsed = adminOrderSchema.safeParse({ ...values, shareLink: checked(form, "shareLink") });
    if (!parsed.success) {
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
        values,
      });
    }
    const created = await createAdminOrder(parsed.data, actor, await siteOrigin());
    orderNo = created.orderNo;
    share = parsed.data.shareLink;
    toWork = checked(form, "goToWork");
    return success();
  });
  if (result.status === "error") return { ...result, values: result.values ?? values };
  refresh(orderNo!);
  if (values.enquiryRef) revalidatePath(`/admin/enquiries/${values.enquiryRef}`);
  redirect(`/admin/orders/${orderNo}${share ? "?share=1" : ""}${toWork ? "#work" : ""}`);
}

export async function changeStatusAction(
  orderId: string,
  orderNo: string,
  _prev: FormState<{ emailed: boolean }>,
  form: FormData,
): Promise<FormState<{ emailed: boolean }>> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = statusChangeSchema.safeParse({
      status: text(form, "status"),
      notify: checked(form, "notify"),
    });
    if (!parsed.success) return failure("Choose a status.");
    const { emailed } = await changeOrderStatus(
      orderId,
      parsed.data.status,
      parsed.data.notify,
      actor,
      await siteOrigin(),
    );
    refresh(orderNo);
    return success(
      { emailed },
      emailed ? "Status updated and the customer was emailed."
        : parsed.data.notify ? "Status updated. The customer email was not sent." : "Status updated.",
    );
  });
}

export async function savePricingAction(
  orderId: string,
  orderNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = pricingSchema.safeParse({
      quotedPrice: text(form, "quotedPrice"),
      advanceReceived: text(form, "advanceReceived"),
      promisedReadyDate: text(form, "promisedReadyDate"),
    });
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? "Please check the amounts.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }
    const changed = await updateOrderPricing(orderId, parsed.data, actor);
    refresh(orderNo);
    return success(undefined, changed ? "Saved." : "Nothing changed.");
  });
}

export async function saveShipmentAction(
  orderId: string,
  orderNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = shipmentSchema.safeParse({
      courierName: text(form, "courierName"),
      trackingNumber: text(form, "trackingNumber"),
    });
    if (!parsed.success)
      return failure(parsed.error.issues[0]?.message ?? "Please check the shipment details.");
    const changed = await updateShipment(orderId, parsed.data, actor);
    refresh(orderNo);
    return success(undefined, changed ? "Shipment saved." : "Nothing changed.");
  });
}

export async function addNoteAction(
  orderId: string,
  orderNo: string,
  _prev: FormState<{ whatsapp: boolean; body: string }>,
  form: FormData,
): Promise<FormState<{ whatsapp: boolean; body: string }>> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = noteSchema.safeParse({
      body: text(form, "body"),
      visibleToCustomer: checked(form, "visibleToCustomer"),
      sendOnWhatsapp: checked(form, "sendOnWhatsapp"),
    });
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? "Write a note.", {
        values: { body: text(form, "body") },
      });
    }
    await addOrderNote(orderId, parsed.data, actor);
    refresh(orderNo);
    return success({ whatsapp: parsed.data.sendOnWhatsapp, body: parsed.data.body }, "Note saved.");
  });
}

export async function cancelOrderAction(
  orderId: string,
  orderNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = cancelSchema.safeParse({
      reason: text(form, "reason"),
      notify: checked(form, "notify"),
    });
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Give a short reason.");
    const { emailed } = await cancelOrder(orderId, parsed.data.reason, parsed.data.notify, actor, await siteOrigin());
    refresh(orderNo);
    return success(undefined, parsed.data.notify && !emailed
      ? "Order cancelled. The customer email was not sent." : "Order cancelled.");
  });
}

export async function reopenOrderAction(orderId: string, orderNo: string): Promise<FormState> {
  return guarded(async () => {
    await reopenOrder(orderId, await adminActor());
    refresh(orderNo);
    return success(undefined, "Order reopened.");
  });
}

export async function setLinkActiveAction(
  orderId: string,
  orderNo: string,
  active: boolean,
): Promise<FormState> {
  return guarded(async () => {
    await setTrackingLinkActive(orderId, active, await adminActor());
    refresh(orderNo);
    return success(undefined, active ? "Link switched on." : "Link switched off.");
  });
}

export async function regenerateLinkAction(orderId: string, orderNo: string): Promise<FormState> {
  return guarded(async () => {
    await regenerateTrackingLink(orderId, await adminActor());
    refresh(orderNo);
    return success(undefined, "New link created. The old link no longer works.");
  });
}

export async function emailLinkAction(orderId: string, orderNo: string): Promise<FormState> {
  return guarded(async () => {
    await emailTrackingLink(orderId, await adminActor(), await siteOrigin());
    refresh(orderNo);
    return success(undefined, "Link emailed to the customer.");
  });
}

export async function addFilesAction(
  orderId: string,
  orderNo: string,
  files: unknown,
): Promise<FormState> {
  return guarded(async () => {
    const parsed = z.array(orderFileSchema).min(1).max(20).safeParse(files);
    if (!parsed.success) return failure("Those files couldn't be added. Upload them again.");
    await addOrderFiles(orderId, parsed.data, await adminActor());
    refresh(orderNo);
    return success(undefined, "Files added.");
  });
}

const refundSchema = z.object({
  note: z.string().trim().min(3, "Write how and when the refund was made").max(300),
});

export async function markRefundedAction(
  orderId: string,
  orderNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = refundSchema.safeParse({ note: text(form, "note") });
    if (!parsed.success)
      return failure("Please add a note.", { fieldErrors: fieldErrors(parsed.error) });
    await markRefunded(orderId, parsed.data.note, { id: actor.id!, name: actor.name! });
    refresh(orderNo);
    return success(undefined, "Marked as refunded.");
  });
}
