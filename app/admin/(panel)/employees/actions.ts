"use server";

import type { StaffTeam } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateTempPassword } from "@/lib/auth/password";
import { NotAuthorisedError, requireAdmin } from "@/lib/auth/staff";
import { checked, echo, failure, fieldErrors, success, text, type FormState } from "@/lib/forms";
import {
  createStaff,
  LastAdminError,
  resetStaffPassword,
  setStaffStatus,
  StaffConflictError,
  updateStaff,
} from "@/lib/services/staff";
import { employeeSchema, newEmployeeSchema } from "@/lib/validation/staff";

export type Credentials = {
  name: string;
  phone: string;
  staffCode: string;
  password: string;
  shareOnWhatsapp: boolean;
};

const FIELDS = ["name", "phone", "email", "team", "tempPassword"];

function teamOf(form: FormData) {
  const value = text(form, "team");
  return value ? (value as StaffTeam) : null;
}

async function guarded<T>(run: () => Promise<FormState<T>>): Promise<FormState<T>> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof NotAuthorisedError) return failure(error.message);
    if (error instanceof StaffConflictError)
      return failure(error.message, { fieldErrors: { [error.field]: error.message } });
    throw error;
  }
}

export async function addEmployee(
  _prev: FormState<Credentials>,
  form: FormData,
): Promise<FormState<Credentials>> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const values = echo(form, FIELDS);
    const parsed = newEmployeeSchema.safeParse({ ...values, team: teamOf(form) });
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
        values,
      });
    try {
      const user = await createStaff(parsed.data, admin.id);
      revalidatePath("/admin/employees");
      return success({
        name: user.name,
        phone: user.phone,
        staffCode: user.staffCode,
        password: parsed.data.tempPassword,
        shareOnWhatsapp: checked(form, "share"),
      });
    } catch (error) {
      if (error instanceof StaffConflictError)
        return failure(error.message, { fieldErrors: { [error.field]: error.message }, values });
      throw error;
    }
  });
}

export async function editEmployee(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const values = echo(form, FIELDS);
    const parsed = employeeSchema.safeParse({ ...values, team: teamOf(form) });
    if (!parsed.success)
      return failure("Please check the highlighted fields.", {
        fieldErrors: fieldErrors(parsed.error),
        values,
      });
    await updateStaff(id, parsed.data, admin.id);
    revalidatePath("/admin/employees");
    return success(undefined, "Saved.");
  });
}

export async function resetPassword(
  id: string,
  name: string,
  phone: string,
  staffCode: string,
): Promise<FormState<Credentials>> {
  return guarded(async () => {
    const admin = await requireAdmin();
    const password = generateTempPassword();
    await resetStaffPassword(id, password, admin.id);
    revalidatePath("/admin/employees");
    return success({ name, phone, staffCode, password, shareOnWhatsapp: true });
  });
}

export async function toggleStatus(id: string, active: boolean) {
  const admin = await requireAdmin();
  if (admin.id === id && !active) return;
  try {
    await setStaffStatus(id, active, admin.id);
  } catch (error) {
    if (!(error instanceof LastAdminError)) throw error;
    redirect("/admin/employees?error=last-admin");
  }
  revalidatePath("/admin/employees");
}
