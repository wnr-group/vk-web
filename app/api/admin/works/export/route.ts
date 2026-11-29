import { getCurrentStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/dates";
import { noStore } from "@/lib/http";
import { listAllWork } from "@/lib/services/work";
import { WORK_PRIORITY_LABELS, WORK_STATUS_LABELS } from "@/lib/work";

export async function GET(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return new Response("Please log in again.", { status: 401, headers: noStore });
  const employee = new URL(request.url).searchParams.get("employee") ?? undefined;
  const { items } = await listAllWork({
    employee: employee && /^[a-z0-9]{10,40}$/.test(employee) ? employee : undefined,
  });
  const csv = toCsv(
    [
      "Job",
      "Order no.",
      "Order",
      "Employee",
      "Priority",
      "Due",
      "Work status",
      "Started",
      "Completed",
    ],
    items.map((w) => [
      w.title,
      w.order.orderNo,
      w.order.title,
      w.assignee.name,
      WORK_PRIORITY_LABELS[w.priority],
      w.dueDate ? formatDate(w.dueDate) : "",
      WORK_STATUS_LABELS[w.status],
      w.startedAt ? formatDate(w.startedAt) : "",
      w.completedAt ? formatDate(w.completedAt) : "",
    ]),
  );
  return new Response(csv, {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vk-works-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
