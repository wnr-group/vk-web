import type { EnquiryStatus } from "@prisma/client";
import { getCurrentStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/dates";
import { noStore } from "@/lib/http";
import { exportEnquiries } from "@/lib/services/enquiries";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_TYPES } from "@/lib/validation/enquiry";

const STATUSES = ["NEW", "REPLIED", "CLOSED"] as const;

export async function GET(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return new Response("Please log in again.", { status: 401, headers: noStore });
  const params = new URL(request.url).searchParams;
  const status = STATUSES.find((s) => s === params.get("status")) as EnquiryStatus | undefined;
  const rangeParam = params.get("range");
  const rows = await exportEnquiries({
    status,
    q: params.get("q")?.slice(0, 80) || undefined,
    range: rangeParam === "30d" || rangeParam === "week" ? rangeParam : undefined,
  });
  const csv = toCsv(
    [
      "Ref",
      "Name",
      "Phone",
      "Email",
      "City",
      "Type",
      "Product",
      "Quantity",
      "Message",
      "Received",
      "Status",
    ],
    rows.map((e) => [
      e.refNo,
      e.name,
      e.phone,
      e.email ?? "",
      e.city ?? "",
      ENQUIRY_TYPES[e.type],
      e.productName ?? "",
      e.quantity ?? "",
      e.message,
      formatDateTime(e.createdAt),
      ENQUIRY_STATUS_LABELS[e.status],
    ]),
  );
  return new Response(csv, {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vk-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
