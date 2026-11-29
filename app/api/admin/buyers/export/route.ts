import type { BuyerStatus } from "@prisma/client";
import { getCurrentStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/dates";
import { noStore } from "@/lib/http";
import { listBuyers } from "@/lib/services/buyers";
import { BUSINESS_TYPE_LABELS, BUYER_STATUS_LABELS } from "@/lib/wholesale";

const STATUSES = ["APPROVED", "ON_HOLD", "DEACTIVATED", "REJECTED"] as const;

export async function GET(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return new Response("Please log in again.", { status: 401, headers: noStore });
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim().slice(0, 80) || undefined;
  const status = STATUSES.find((s) => s === params.get("status")) as BuyerStatus | undefined;
  const { pending, rows } = await listBuyers({ q, status });
  const list = [...(status ? [] : pending.map((b) => ({ ...b, quotes: 0, won: 0 }))), ...rows];
  const csv = toCsv(
    [
      "Business",
      "Type",
      "Contact",
      "Mobile",
      "Email",
      "City & state",
      "GSTIN",
      "Status",
      "Quotes",
      "Won",
      "Applied",
      "Last active",
    ],
    list.map((b) => [
      b.businessName,
      BUSINESS_TYPE_LABELS[b.businessType],
      b.contactName,
      b.mobile,
      b.email,
      b.cityState,
      b.gstin ?? "",
      BUYER_STATUS_LABELS[b.status],
      b.quotes,
      b.won,
      formatDate(b.createdAt),
      b.lastActiveAt ? formatDate(b.lastActiveAt) : "",
    ]),
  );
  return new Response(csv, {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vk-buyers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
