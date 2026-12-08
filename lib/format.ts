export const MAX_PAISE = 2_147_483_647; // PostgreSQL integer columns

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatRupees(paise: number) {
  return paise % 100 === 0 ? `₹${rupees.format(paise / 100)}` : formatRupeesExact(paise);
}

const exactRupees = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatRupeesExact(paise: number) {
  return `₹${exactRupees.format(paise / 100)}`;
}

export function rupeesToPaise(rupeesValue: number) {
  return Math.round(rupeesValue * 100);
}

export function paiseToRupeesInput(paise: number | null | undefined) {
  return paise == null ? "" : String(Math.round(paise) / 100);
}

export function parseRupees(input: string): number | null | "invalid" {
  const cleaned = input.replace(/[₹,\s]/g, "").replace(/^rs\.?/i, "");
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return "invalid";
  const paise = rupeesToPaise(Number(cleaned));
  return paise > MAX_PAISE ? "invalid" : paise;
}

export function formatRupeesCompact(paise: number) {
  const rupees = paise / 100;
  if (rupees >= 1_00_00_000)
    return `₹${(rupees / 1_00_00_000).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (rupees >= 1_00_000) return `₹${(rupees / 1_00_000).toFixed(2).replace(/\.?0+$/, "")} L`;
  return formatRupees(paise);
}
