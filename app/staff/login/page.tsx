import type { Metadata } from "next";
import { LoginForm } from "@/components/staff/auth-forms";

export const metadata: Metadata = { title: "Staff login" };

export default function StaffLoginPage() {
  return <LoginForm />;
}
