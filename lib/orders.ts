import type {
  ItemCategory,
  OrderEventType,
  OrderKind,
  OrderSource,
  OrderStatus,
  PaymentStatus,
} from "@prisma/client";
import type { ChipTone } from "@/components/ui/chip";
import { normalizeIndianMobile } from "@/lib/phone";

export const ORDER_STAGES = [
  "RECEIVED",
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY_TO_SHIP",
  "SHIPPED",
  "DELIVERED",
] as const satisfies readonly OrderStatus[];
export const ORDER_STATUSES = [
  ...ORDER_STAGES,
  "CANCELLED",
] as const satisfies readonly OrderStatus[];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: "Received",
  CONFIRMED: "Confirmed",
  IN_PRODUCTION: "In Production",
  READY_TO_SHIP: "Ready to Ship",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const ORDER_STATUS_TONE: Record<OrderStatus, ChipTone> = {
  RECEIVED: "mute",
  CONFIRMED: "info",
  IN_PRODUCTION: "warn",
  READY_TO_SHIP: "purple",
  SHIPPED: "gold",
  DELIVERED: "ok",
  CANCELLED: "bad",
};

export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  RECEIVED: "We have your order and will contact you soon.",
  CONFIRMED: "Price and timeline confirmed with you.",
  IN_PRODUCTION: "Our craftsmen are working on your piece.",
  READY_TO_SHIP: "Finished, packed and ready to dispatch.",
  SHIPPED: "On the way to you.",
  DELIVERED: "Delivered. Enjoy your piece!",
  CANCELLED: "This order was cancelled. Message us if this is unexpected.",
};

export const ORDER_KIND_LABELS: Record<OrderKind, string> = {
  CATALOG: "Catalogue order",
  FREE_ORDER: "Free Order",
  WHOLESALE: "Wholesale",
};

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  FURNISHED: "Furnished",
  SEMI_FURNISHED: "Semi-Furnished",
  FREE: "Free Order",
  WHOLESALE: "Wholesale",
};
export const ITEM_CATEGORY_TONE: Record<ItemCategory, ChipTone> = {
  FURNISHED: "ok",
  SEMI_FURNISHED: "gold",
  FREE: "purple",
  WHOLESALE: "info",
};

export const ORDER_SOURCE_LABELS: Record<OrderSource, string> = {
  WEBSITE: "website",
  PHONE: "phone",
  WHATSAPP: "WhatsApp",
  WORKSHOP: "workshop",
  ENQUIRY: "enquiry",
  QUOTE: "wholesale quote",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  NOT_ONLINE: "Not online",
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};
export const PAYMENT_STATUS_TONE: Record<PaymentStatus, ChipTone> = {
  NOT_ONLINE: "mute",
  PENDING: "warn",
  PAID: "ok",
  FAILED: "bad",
  REFUNDED: "mute",
};

export const SIZE_UNITS = { inches: "in", feet: "ft", cm: "cm", mm: "mm" } as const;
export type SizeUnit = keyof typeof SIZE_UNITS;

export const OPEN_STATUSES: OrderStatus[] = [
  "RECEIVED",
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY_TO_SHIP",
];

export type TransitionCheck = { ok: true } | { ok: false; reason: string };

export function checkStatusChange(
  from: OrderStatus,
  to: OrderStatus,
  paymentStatus: PaymentStatus = "NOT_ONLINE",
): TransitionCheck {
  if (from === to) return { ok: false, reason: `The order is already ${ORDER_STATUS_LABELS[to]}.` };
  if (from === "CANCELLED")
    return { ok: false, reason: "This order is cancelled. Reopen it first." };
  if (to === "CANCELLED") return { ok: false, reason: "Use “Cancel order” and give a reason." };
  if (paymentStatus === "PENDING")
    return { ok: false, reason: "Wait for payment before changing this order’s status." };
  if (paymentStatus === "REFUNDED" && (OPEN_STATUSES.includes(from) || OPEN_STATUSES.includes(to)))
    return { ok: false, reason: "This order was refunded. Its items cannot enter fulfillment." };
  if (from === "DELIVERED" && to !== "SHIPPED")
    return { ok: false, reason: "This order is delivered. It can only be moved back to Shipped." };
  return { ok: true };
}

export function balanceDue(quotedPrice: number | null, advanceReceived: number) {
  return quotedPrice == null ? null : Math.max(0, quotedPrice - advanceReceived);
}

export function isOverdue(promisedReadyDate: Date | null, status: OrderStatus, now = new Date()) {
  if (!promisedReadyDate || !OPEN_STATUSES.includes(status)) return false;
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return promisedReadyDate.getTime() < today.getTime();
}

type SizeParts = {
  width?: unknown;
  height?: unknown;
  depth?: unknown;
  sizeUnit?: string | null;
  sizeText?: string | null;
};

function trimNumber(value: unknown) {
  if (value == null || value === "") return null;
  const n = Number(String(value));
  return Number.isFinite(n) ? String(Number(n.toFixed(2))) : null;
}

export function formatSize(item: SizeParts) {
  const parts = [item.width, item.height, item.depth]
    .map(trimNumber)
    .filter((v): v is string => v !== null);
  if (parts.length) {
    const unit =
      item.sizeUnit && item.sizeUnit in SIZE_UNITS
        ? SIZE_UNITS[item.sizeUnit as SizeUnit]
        : (item.sizeUnit ?? "");
    return `${parts.join(" × ")}${unit ? ` ${unit}` : ""}`;
  }
  return item.sizeText?.trim() || null;
}

export function joinParts(...parts: (string | null | undefined)[]) {
  return parts.filter((p) => p && p.trim()).join(" · ") || null;
}

export function splitCityPin(input: string) {
  const value = input.trim().replace(/\s+/g, " ");
  const pin = value.match(/\b\d{6}\b/)?.[0] ?? null;
  const city = (pin ? value.replace(pin, "") : value)
    .replace(/[,\-–\s]+$/g, "")
    .replace(/^[,\-–\s]+/g, "")
    .trim();
  return { city: city || null, pin };
}

export function phonesMatch(a: string, b: string) {
  const left = normalizeIndianMobile(a);
  return left !== null && left === normalizeIndianMobile(b);
}

export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, Math.min(3, user.length))}•••@${domain}`;
}

export type TimelineEvent = { type: OrderEventType; toStatus: OrderStatus | null; createdAt: Date };
export type TimelineStage = {
  status: OrderStatus;
  label: string;
  state: "done" | "current" | "pending";
  date: Date | null;
};

export function buildTimeline(
  current: OrderStatus,
  events: TimelineEvent[],
  createdAt: Date,
): TimelineStage[] {
  const reached = new Map<OrderStatus, Date>();
  reached.set("RECEIVED", createdAt);
  for (const e of [...events].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
    if (
      (e.type === "STATUS_CHANGED" || e.type === "CREATED" || e.type === "REOPENED") &&
      e.toStatus
    )
      reached.set(e.toStatus, e.createdAt);
  }
  const index = current === "CANCELLED" ? -1 : ORDER_STAGES.indexOf(current);
  return ORDER_STAGES.map((status, i) => ({
    status,
    label: ORDER_STATUS_LABELS[status],
    state: i < index ? "done" : i === index ? "current" : "pending",
    date: i <= index ? (reached.get(status) ?? null) : null,
  }));
}

export function customerStatusMessage(status: OrderStatus) {
  return `${ORDER_STATUS_LABELS[status]} — ${ORDER_STATUS_DESCRIPTIONS[status]}`;
}
