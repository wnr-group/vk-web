import { getCurrentStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/dates";
import { noStore } from "@/lib/http";
import { parseOrderFilters } from "@/lib/order-filters";
import {
  balanceDue,
  ITEM_CATEGORY_LABELS,
  ORDER_SOURCE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/orders";
import { formatIndianMobile } from "@/lib/phone";
import { exportOrders } from "@/lib/services/orders";

const rupees = (paise: number | null) => (paise == null ? "" : (paise / 100).toFixed(2));

export async function GET(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN" || staff.mustChangePassword)
    return new Response("Please log in again.", { status: 401, headers: noStore });
  const filters = parseOrderFilters(new URL(request.url).searchParams);
  const orders = await exportOrders(filters);
  const header = [
    "Order no.",
    "Created",
    "Item",
    "Category",
    "Customer",
    "Phone",
    "Email",
    "City",
    "PIN",
    "Source",
    "Status",
    "Payment",
    "Quoted (₹)",
    "Advance (₹)",
    "Balance (₹)",
    "Promised ready",
    "Courier",
    "Tracking no.",
    "Link",
  ];
  const lines = orders.map((o) => [
    o.orderNo,
    formatDate(o.createdAt),
    o.title,
    o.items[0] ? ITEM_CATEGORY_LABELS[o.items[0].category] : "",
    o.contactName,
    formatIndianMobile(o.contactPhone),
    o.contactEmail,
    o.city,
    o.pin,
    ORDER_SOURCE_LABELS[o.source],
    ORDER_STATUS_LABELS[o.status],
    PAYMENT_STATUS_LABELS[o.paymentStatus],
    rupees(o.quotedPrice),
    rupees(o.advanceReceived),
    rupees(balanceDue(o.quotedPrice, o.advanceReceived)),
    o.promisedReadyDate ? formatDate(o.promisedReadyDate) : "",
    o.courierName,
    o.trackingNumber,
    o.trackingLinks[0]?.isActive ? "On" : "Off",
  ]);
  const csv = toCsv(header, lines);
  return new Response(csv, {
    headers: {
      ...noStore,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vk-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
