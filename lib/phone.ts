export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
}

export function formatIndianMobile(e164: string) {
  const local = e164.replace(/^\+91/, "");
  return local.length === 10 ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : e164;
}

export function maskPhone(e164: string) {
  const local = e164.replace(/^\+91/, "");
  return local.length === 10 ? `${local.slice(0, 2)}•••• ${local.slice(6)}` : e164;
}

export function whatsappLink(e164: string, text?: string) {
  const number = e164.replace(/\D/g, "");
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
