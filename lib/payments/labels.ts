export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
  emi: "EMI",
};

export function paymentMethodLabel(method: string | null | undefined) {
  if (!method) return "Online";
  return PAYMENT_METHOD_LABELS[method] ?? method;
}
