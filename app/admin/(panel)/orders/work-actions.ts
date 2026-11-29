"use server";

import { revalidatePath } from "next/cache";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import { OrderActionError, type OrderActor } from "@/lib/services/order-shared";
import { allocateWork, removeWorkItem, updateWorkItem } from "@/lib/services/work";
import { workItemSchema } from "@/lib/validation/work";

async function adminActor(): Promise<OrderActor> {
  const admin = await requireAdmin();
  return { type: "STAFF", id: admin.id, name: admin.name };
}

function refresh(orderNo: string) {
  revalidatePath(`/admin/orders/${orderNo}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin/works");
}

async function guarded(run: () => Promise<FormState>): Promise<FormState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof NotAuthorisedError || error instanceof OrderActionError)
      return failure(error.message);
    throw error;
  }
}

function readWorkItem(form: FormData) {
  return workItemSchema.safeParse({
    title: text(form, "title"),
    assigneeId: text(form, "assigneeId"),
    priority: text(form, "priority") || "NORMAL",
    dueDate: text(form, "dueDate"),
    instructions: text(form, "instructions"),
  });
}

export async function allocateWorkAction(
  orderId: string,
  orderNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = readWorkItem(form);
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? "Please check the job.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }
    await allocateWork(orderId, parsed.data, actor);
    refresh(orderNo);
    return success(undefined, "Job allocated.");
  });
}

export async function updateWorkAction(
  workId: string,
  orderNo: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const actor = await adminActor();
    const parsed = readWorkItem(form);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Please check the job.");
    await updateWorkItem(workId, parsed.data, actor);
    refresh(orderNo);
    return success(undefined, "Job saved.");
  });
}

export async function removeWorkAction(workId: string, orderNo: string): Promise<FormState> {
  return guarded(async () => {
    await removeWorkItem(workId, await adminActor());
    refresh(orderNo);
    return success(undefined, "Job removed.");
  });
}
