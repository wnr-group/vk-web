import { parseQuoteFilters } from "@/components/admin/quotes-tab";
import { getCurrentStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/dates";
import { noStore } from "@/lib/http";
import { listQuotes } from "@/lib/services/quotes";
import { QUOTE_STATUS_LABELS } from "@/lib/wholesale";

export async function GET(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return new Response("Please log in again.", { status: 401, headers: noStore });
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const { rows } = await listQuotes(parseQuoteFilters(sp), "export");
  const csv = toCsv(
    ["Request", "Buyer", "City", "Products", "Received", "Status"],
    rows.map((r) => [
      r.quoteNo,
      r.businessName,
      r.city,
      r.products,
      formatDateTime(r.sentAt),
      QUOTE_STATUS_LABELS[r.status],
    ]),
  );
  return new Response(csv, {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vk-quotes-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
