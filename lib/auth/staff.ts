import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getStaffById } from "@/lib/services/staff";
import { readSession } from "./session";

export type CurrentStaff = NonNullable<Awaited<ReturnType<typeof getStaffById>>>;

export const getCurrentStaff = cache(async (): Promise<CurrentStaff | null> => {
  const session = await readSession("staff");
  if (!session) return null;
  const user = await getStaffById(session.sub);
  if (!user || user.status !== "ACTIVE" || user.sessionVersion !== session.v) return null;
  return user;
});

export async function requireStaffPage({ allowPasswordChange = false } = {}) {
  const session = await readSession("staff");
  if (!session) redirect("/staff/login");
  const user = await getCurrentStaff();
  if (!user) redirect("/staff/session-expired");
  if (user.mustChangePassword && !allowPasswordChange) redirect("/staff/change-password");
  return user;
}

export async function requireAdminPage() {
  const user = await requireStaffPage();
  if (user.role !== "ADMIN") redirect("/work");
  return user;
}

export class NotAuthorisedError extends Error {
  constructor() {
    super("You are not allowed to do this. Please log in again.");
  }
}

export async function requireAdmin() {
  const user = await getCurrentStaff();
  if (!user || user.role !== "ADMIN" || user.mustChangePassword) throw new NotAuthorisedError();
  return user;
}

export function homeFor(role: string) {
  return role === "ADMIN" ? "/admin" : "/work";
}
