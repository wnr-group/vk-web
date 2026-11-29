import "server-only";
import type { Prisma } from "@prisma/client";

const FORMATS = {
  enquiry: { prefix: "ENQ-", pad: 4 },
  employee: { prefix: "EMP-", pad: 3 },
  order: { prefix: "VK-OR-", pad: 4 },
  freeOrder: { prefix: "VK-FO-", pad: 4 },
  wholesaleOrder: { prefix: "VK-WS-", pad: 4 },
  quote: { prefix: "QR-", pad: 4 },
} as const;

export type CounterName = keyof typeof FORMATS;

export async function nextNumber(tx: Prisma.TransactionClient, name: CounterName) {
  const rows = await tx.$queryRaw<{ value: number }[]>`
    INSERT INTO counters (name, value) VALUES (${name}, 1)
    ON CONFLICT (name) DO UPDATE SET value = counters.value + 1
    RETURNING value`;
  const { prefix, pad } = FORMATS[name];
  return `${prefix}${String(rows[0].value).padStart(pad, "0")}`;
}
