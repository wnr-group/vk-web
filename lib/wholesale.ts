import type { BuyerStatus, BusinessType, QuoteStatus } from "@prisma/client";
import type { ChipTone } from "@/components/ui/chip";

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  INTERIOR_FIRM: "Interior firm",
  DEALER_RETAILER: "Dealer / retailer",
  CONTRACTOR_BUILDER: "Contractor / builder",
  CARPENTER: "Carpenter",
  OTHER: "Other",
};

export const BUYER_STATUS_LABELS: Record<BuyerStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  ON_HOLD: "On hold",
  DEACTIVATED: "Deactivated",
  REJECTED: "Rejected",
};

export const BUYER_STATUS_TONE: Record<BuyerStatus, ChipTone> = {
  PENDING: "warn",
  APPROVED: "ok",
  ON_HOLD: "purple",
  DEACTIVATED: "bad",
  REJECTED: "bad",
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: "Draft",
  NEW: "New",
  QUOTED: "Quoted",
  WON: "Won",
  CLOSED: "Closed",
};

export const QUOTE_STATUS_TONE: Record<QuoteStatus, ChipTone> = {
  DRAFT: "mute",
  NEW: "info",
  QUOTED: "gold",
  WON: "ok",
  CLOSED: "mute",
};

export const QUOTE_STATUS_ACCENT: Record<QuoteStatus, string> = {
  DRAFT: "#BFA98A",
  NEW: "#2F5D8A",
  QUOTED: "#C9973A",
  WON: "#2F6B3F",
  CLOSED: "#BFA98A",
};

export type BuyerLoginBlock = "pending" | "hold";

export function loginBlockFor(status: BuyerStatus): BuyerLoginBlock | null {
  if (status === "APPROVED") return null;
  return status === "PENDING" ? "pending" : "hold";
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function quoteSummary(names: string[]) {
  if (names.length === 0) return "No products";
  const short = names.map((n) =>
    n
      .split(/\s[–—-]\s|,/)[0]!
      .trim()
      .toLowerCase(),
  );
  const shown = short.slice(0, 3).join(", ");
  return `${names.length} product${names.length === 1 ? "" : "s"} · ${shown}${names.length > 3 ? "…" : ""}`;
}

export function isBelowMoq(quantity: number, moq: number | null) {
  return moq != null && quantity < moq;
}

export const REPLY_CHANNEL_LABELS = {
  EMAIL_WHATSAPP: "Email + WhatsApp",
  EMAIL: "Email only",
  PHONE: "Phone call",
} as const;

export const SEND_VIA_LABELS = {
  EMAIL_WHATSAPP: "Email + WhatsApp",
  EMAIL: "Email only",
} as const;
