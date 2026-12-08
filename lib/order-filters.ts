import { parsePageNumber } from "@/lib/pagination";
import type { ItemCategory, OrderStatus, PaymentStatus } from "@prisma/client";
import { ORDER_STATUSES } from "@/lib/orders";
import { parseCalendarDate } from "@/lib/dates";

export const CATEGORY_FILTERS = {
  FURNISHED: "Furnished",
  SEMI_FURNISHED: "Semi-Furnished",
  FREE: "Free Order",
} as const satisfies Partial<Record<ItemCategory, string>>;
export const PAYMENT_FILTERS = {
  PAID: "Paid",
  PENDING: "Pending",
  NOT_ONLINE: "Not online",
} as const satisfies Partial<Record<PaymentStatus, string>>;
export const RANGE_FILTERS = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  month: "This month",
  custom: "Custom range…",
} as const;

export type ParsedOrderFilters = {
  status?: OrderStatus;
  q: string;
  category?: keyof typeof CATEGORY_FILTERS;
  payment?: keyof typeof PAYMENT_FILTERS;
  range?: keyof typeof RANGE_FILTERS;
  from?: string;
  to?: string;
  assigned?: string;
  page: number;
};

function isoDate(value: string | undefined) {
  return value && parseCalendarDate(value) ? value : undefined;
}

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function read(params: Params, key: string) {
  const value = params instanceof URLSearchParams ? params.get(key) : params[key];
  return typeof value === "string" ? value : undefined;
}

function pick<T extends string>(value: string | undefined, allowed: readonly T[]) {
  return allowed.find((a) => a === value);
}

function assignedFilter(value: string | undefined) {
  return value === "unassigned" || (value && /^[a-z0-9]{10,40}$/.test(value)) ? value : undefined;
}

export function parseOrderFilters(params: Params): ParsedOrderFilters {
  return {
    status: pick(read(params, "status"), ORDER_STATUSES),
    q: (read(params, "q") ?? "").slice(0, 80),
    category: pick(
      read(params, "category"),
      Object.keys(CATEGORY_FILTERS) as (keyof typeof CATEGORY_FILTERS)[],
    ),
    payment: pick(
      read(params, "payment"),
      Object.keys(PAYMENT_FILTERS) as (keyof typeof PAYMENT_FILTERS)[],
    ),
    range: pick(
      read(params, "range"),
      Object.keys(RANGE_FILTERS) as (keyof typeof RANGE_FILTERS)[],
    ),
    from: isoDate(read(params, "from")),
    to: isoDate(read(params, "to")),
    assigned: assignedFilter(read(params, "assigned")),
    page: parsePageNumber(read(params, "page")),
  };
}

export function orderFilterQuery(filters: Partial<ParsedOrderFilters>) {
  const params = new URLSearchParams();
  for (const key of [
    "status",
    "q",
    "category",
    "payment",
    "range",
    "from",
    "to",
    "assigned",
    "page",
  ] as const) {
    const value = filters[key];
    if (value !== undefined && value !== "" && !(key === "page" && value === 1))
      params.set(key, String(value));
  }
  return params.toString();
}
