import { getCurrentStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/dates";
import { noStore } from "@/lib/http";
import { exportSubscribers } from "@/lib/services/newsletter";

export async function GET() {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return new Response("Please log in again.", { status: 401, headers: noStore });
  const rows = await exportSubscribers();
  const csv = toCsv(
    ["Email", "Where", "Joined"],
    rows.map((s) => [s.email, s.source ?? "", formatDateTime(s.createdAt)]),
  );
  return new Response(csv, {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vk-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
