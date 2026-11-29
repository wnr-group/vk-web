import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/staff/auth-forms";
import { requireStaffPage } from "@/lib/auth/staff";

export const metadata: Metadata = { title: "Change password" };
export const instant = false;

export default async function ChangePasswordPage() {
  const staff = await requireStaffPage({ allowPasswordChange: true });
  return <ChangePasswordForm forced={staff.mustChangePassword} name={staff.name} />;
}
