import clsx from "clsx";
import type { ComponentProps } from "react";

export type ChipTone = "ok" | "info" | "warn" | "bad" | "mute" | "gold" | "purple";

const tones: Record<ChipTone, string> = {
  ok: "bg-chip-ok text-chip-ok-fg",
  info: "bg-chip-info text-chip-info-fg",
  warn: "bg-chip-warn text-chip-warn-fg",
  bad: "bg-chip-bad text-chip-bad-fg",
  mute: "bg-chip-mute text-chip-mute-fg",
  gold: "bg-chip-gold text-chip-gold-fg",
  purple: "bg-chip-purple text-chip-purple-fg",
};

export function Chip({
  tone = "mute",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: ChipTone }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-tight font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export const ORDER_STATUSES = [
  "Received",
  "Confirmed",
  "In Production",
  "Ready to Ship",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;
export type OrderStatusLabel = (typeof ORDER_STATUSES)[number];
export const orderStatusTone: Record<OrderStatusLabel, ChipTone> = {
  Received: "mute",
  Confirmed: "info",
  "In Production": "warn",
  "Ready to Ship": "purple",
  Shipped: "gold",
  Delivered: "ok",
  Cancelled: "bad",
};

export const WORK_STATUSES = ["Not Started", "In Progress", "Completed"] as const;
export type WorkStatusLabel = (typeof WORK_STATUSES)[number];
export const workStatusTone: Record<WorkStatusLabel, ChipTone> = {
  "Not Started": "mute",
  "In Progress": "warn",
  Completed: "ok",
};

export const QUOTE_STATUSES = ["New", "Quoted", "Won", "Closed"] as const;
export type QuoteStatusLabel = (typeof QUOTE_STATUSES)[number];
export const quoteStatusTone: Record<QuoteStatusLabel, ChipTone> = {
  New: "info",
  Quoted: "gold",
  Won: "ok",
  Closed: "mute",
};

export const BUYER_STATUSES = [
  "Pending",
  "Approved",
  "On hold",
  "Deactivated",
  "Rejected",
] as const;
export type BuyerStatusLabel = (typeof BUYER_STATUSES)[number];
export const buyerStatusTone: Record<BuyerStatusLabel, ChipTone> = {
  Pending: "warn",
  Approved: "ok",
  "On hold": "purple",
  Deactivated: "bad",
  Rejected: "bad",
};

export const PAYMENT_STATUSES = ["Not online", "Pending", "Paid", "Failed", "Refunded"] as const;
export type PaymentStatusLabel = (typeof PAYMENT_STATUSES)[number];
export const paymentStatusTone: Record<PaymentStatusLabel, ChipTone> = {
  "Not online": "mute",
  Pending: "warn",
  Paid: "ok",
  Failed: "bad",
  Refunded: "mute",
};

export const ENQUIRY_STATUSES = ["New", "Replied", "Closed"] as const;
export type EnquiryStatusLabel = (typeof ENQUIRY_STATUSES)[number];
export const enquiryStatusTone: Record<EnquiryStatusLabel, ChipTone> = {
  New: "info",
  Replied: "ok",
  Closed: "mute",
};

export const PRIORITIES = ["High", "Normal", "Low"] as const;
export type PriorityLabel = (typeof PRIORITIES)[number];
export const priorityTone: Record<PriorityLabel, ChipTone> = {
  High: "bad",
  Normal: "mute",
  Low: "mute",
};
