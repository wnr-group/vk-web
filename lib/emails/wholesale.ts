import { formatIndianMobile } from "@/lib/phone";
import { site } from "@/lib/site";
import { button, escapeHtml, layout, rows, type Email } from "./layout";

export type BuyerEmailData = {
  businessName: string;
  businessType: string;
  contactName: string;
  mobile: string;
  email: string;
  cityState: string;
  gstin: string | null;
  interests: string;
  note: string | null;
};

const para = (text: string) =>
  `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">${text}</p>`;

export function buyerApplicationReceived(b: BuyerEmailData): Email {
  const subject = `We received your wholesale application — ${site.brand}`;
  const html = layout(
    "Your application is with VK",
    `${para(`Hello ${escapeHtml(b.contactName)}, thank you for applying for a wholesale account for <strong>${escapeHtml(b.businessName)}</strong>.`)}
${para("We review every account personally, usually within 1 working day. We may call to confirm your business. You will get another email as soon as you can log in.")}`,
  );
  const text = `Hello ${b.contactName},\n\nThank you for applying for a wholesale account for ${b.businessName}. We review every account personally, usually within 1 working day. You will get another email as soon as you can log in.`;
  return { subject, html, text };
}

export function buyerApplicationToVk(b: BuyerEmailData & { adminUrl: string }): Email {
  const subject = `New wholesale application — ${b.businessName} (${b.cityState})`;
  const html = layout(
    subject,
    `<table role="presentation" cellpadding="0" cellspacing="0">${rows([
      ["Business", b.businessName],
      ["Type", b.businessType],
      ["City & state", b.cityState],
      ["GSTIN", b.gstin ?? "Not given"],
      ["Contact", b.contactName],
      ["Mobile", formatIndianMobile(b.mobile)],
      ["Email", b.email],
      ["Interested in", b.interests || "—"],
      ["Note", b.note],
    ])}</table><p style="margin:20px 0 0">${button(b.adminUrl, "Review in admin")}</p>`,
  );
  const text = `${subject}\n\nContact: ${b.contactName} · ${formatIndianMobile(b.mobile)} · ${b.email}\nGSTIN: ${b.gstin ?? "Not given"}\n\n${b.adminUrl}`;
  return { subject, html, text };
}

export function buyerApproved(b: {
  contactName: string;
  businessName: string;
  loginUrl: string;
}): Email {
  const subject = `Your wholesale account is approved — ${site.brand}`;
  const html = layout(
    "You can log in now",
    `${para(`Hello ${escapeHtml(b.contactName)}, the wholesale account for <strong>${escapeHtml(b.businessName)}</strong> is approved.`)}
${para("Browse the full wholesale range, add products to your quote list and send a Get Quote request — VK replies with your prices.")}
<p>${button(b.loginUrl, "Log in to wholesale")}</p>`,
  );
  const text = `Hello ${b.contactName},\n\nThe wholesale account for ${b.businessName} is approved. Log in: ${b.loginUrl}`;
  return { subject, html, text };
}

export function buyerNotApproved(b: {
  contactName: string;
  businessName: string;
  status: "ON_HOLD" | "REJECTED" | "DEACTIVATED";
  phone: string;
}): Email {
  const headline =
    b.status === "REJECTED" ? "We couldn't approve your account" : "Your account is on hold";
  const subject = `${headline} — ${site.brand} wholesale`;
  const html = layout(
    headline,
    `${para(`Hello ${escapeHtml(b.contactName)}, ${b.status === "REJECTED" ? "we were not able to approve the wholesale account" : "the wholesale account"} for <strong>${escapeHtml(b.businessName)}</strong>${b.status === "REJECTED" ? "" : " is on hold for now"}.`)}
${para(`Please call or WhatsApp VK on ${escapeHtml(b.phone)} and we will help.`)}`,
  );
  const text = `Hello ${b.contactName},\n\n${headline} (${b.businessName}). Please call or WhatsApp VK on ${b.phone}.`;
  return { subject, html, text };
}

export function buyerPasswordReset(name: string, link: string): Email {
  const subject = `Reset your ${site.brand} wholesale password`;
  const html = layout(
    "Reset your password",
    `${para(`Hello ${escapeHtml(name)}, use the button below to choose a new password. The link works once and expires in 1 hour.`)}
<p>${button(link, "Choose a new password")}</p>
<p style="font-size:13px;color:#6B5644;margin-top:16px">If you didn't ask for this, you can ignore this email — your password stays the same.</p>`,
  );
  const text = `Hello ${name},\n\nChoose a new password (link expires in 1 hour):\n${link}\n\nIf you didn't ask for this, ignore this email.`;
  return { subject, html, text };
}

type QuoteLine = { label: string; quantity: string };

function lineTable(lines: QuoteLine[]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0">${rows(
    lines.map((l) => [l.label, l.quantity]),
  )}</table>`;
}

export function quoteRequestToVk(q: {
  quoteNo: string;
  businessName: string;
  contactName: string;
  mobile: string;
  cityState: string;
  note: string | null;
  lines: QuoteLine[];
  adminUrl: string;
}): Email {
  const subject = `New quote request ${q.quoteNo} — ${q.businessName}`;
  const html = layout(
    subject,
    `${para(`${escapeHtml(q.contactName)} · ${escapeHtml(formatIndianMobile(q.mobile))} · ${escapeHtml(q.cityState)}`)}
${lineTable(q.lines)}
${q.note ? para(`<strong>Note:</strong> ${escapeHtml(q.note)}`) : ""}
<p style="margin:20px 0 0">${button(q.adminUrl, "Answer in admin")}</p>`,
  );
  const text = `${subject}\n\n${q.lines.map((l) => `${l.label} — ${l.quantity}`).join("\n")}\n\n${q.note ?? ""}\n\n${q.adminUrl}`;
  return { subject, html, text };
}

export function quoteRequestCopy(q: {
  quoteNo: string;
  contactName: string;
  lines: QuoteLine[];
  quotesUrl: string;
}): Email {
  const subject = `Quote request ${q.quoteNo} sent — ${site.brand}`;
  const html = layout(
    `Quote request ${q.quoteNo} sent`,
    `${para(`Hello ${escapeHtml(q.contactName)}, VK has your request and will reply with prices, usually within 1 working day.`)}
${lineTable(q.lines)}
<p style="margin:20px 0 0">${button(q.quotesUrl, "View my quote requests")}</p>`,
  );
  const text = `Hello ${q.contactName},\n\nVK has your quote request ${q.quoteNo} and will reply with prices, usually within 1 working day.\n\n${q.lines.map((l) => `${l.label} — ${l.quantity}`).join("\n")}\n\n${q.quotesUrl}`;
  return { subject, html, text };
}

export function quoteSentToBuyer(q: {
  quoteNo: string;
  contactName: string;
  total: string;
  note: string | null;
  validUntil: Date | null;
  quotesUrl: string;
}): Email {
  const valid = q.validUntil
    ? q.validUntil.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;
  const subject = `Your prices for ${q.quoteNo} are ready — ${site.brand}`;
  const html = layout(
    `Prices for ${q.quoteNo}`,
    `${para(`Hello ${escapeHtml(q.contactName)}, VK has sent prices for your quote request.`)}
<table role="presentation" cellpadding="0" cellspacing="0">${rows([
      ["Quoted total", q.total],
      ["Valid till", valid],
      ["VK's note", q.note],
    ])}</table>
<p style="margin:20px 0 0">${button(q.quotesUrl, "See the full quote")}</p>`,
  );
  const text = `Hello ${q.contactName},\n\nPrices for ${q.quoteNo}: ${q.total}${valid ? ` (valid till ${valid})` : ""}.\n${q.note ?? ""}\n\n${q.quotesUrl}`;
  return { subject, html, text };
}
