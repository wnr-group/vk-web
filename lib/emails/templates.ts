import { formatIndianMobile } from "@/lib/phone";
import { site } from "@/lib/site";
import { button, escapeHtml, layout, rows, type Email } from "./layout";

export type EnquiryEmailData = {
  refNo: string;
  typeLabel: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  productName: string | null;
  quantity: string | null;
  message: string;
  whatsappOptIn: boolean;
  adminUrl: string;
};

export function enquiryToVk(e: EnquiryEmailData): Email {
  const subject = `New enquiry ${e.refNo} — ${e.typeLabel} from ${e.name}`;
  const details = rows([
    ["Reference", e.refNo],
    ["Type", e.typeLabel],
    ["Name", e.name],
    ["Phone", formatIndianMobile(e.phone)],
    ["Email", e.email],
    ["City", e.city],
    ["Product", e.productName],
    ["Quantity", e.quantity],
    ["WhatsApp updates", e.whatsappOptIn ? "Yes" : "No"],
    ["Message", e.message],
  ]);
  const html = layout(
    subject,
    `<table role="presentation" cellpadding="0" cellspacing="0">${details}</table><p style="margin:20px 0 0">${button(e.adminUrl, "Open in admin")}</p>`,
  );
  const text = `${subject}\n\nPhone: ${formatIndianMobile(e.phone)}\nEmail: ${e.email ?? "-"}\nCity: ${e.city ?? "-"}\nProduct: ${e.productName ?? "-"}\nQuantity: ${e.quantity ?? "-"}\n\n${e.message}\n\n${e.adminUrl}`;
  return { subject, html, text };
}

export function enquiryConfirmation(e: EnquiryEmailData): Email {
  const subject = `We received your enquiry — ref. ${e.refNo}`;
  const html = layout(
    "Thank you — we have your enquiry",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Hello ${escapeHtml(e.name)}, thank you for contacting ${escapeHtml(site.brand)}. We will reply on phone or WhatsApp within 1 working day.</p>
<table role="presentation" cellpadding="0" cellspacing="0">${rows([
      ["Reference", e.refNo],
      ["About", e.typeLabel],
      ["Product", e.productName],
      ["Your message", e.message],
    ])}</table>`,
  );
  const text = `Hello ${e.name},\n\nThank you for contacting ${site.brand}. Your enquiry reference is ${e.refNo}. We will reply within 1 working day.\n\nYour message:\n${e.message}`;
  return { subject, html, text };
}

export function staffPasswordReset(name: string, link: string): Email {
  const subject = `Reset your ${site.brand} staff password`;
  const html = layout(
    "Reset your password",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Hello ${escapeHtml(name)}, use the button below to choose a new password. The link works once and expires in 1 hour.</p>
<p>${button(link, "Choose a new password")}</p>
<p style="font-size:13px;color:#6B5644;margin-top:16px">If you didn't ask for this, you can ignore this email — your password stays the same.</p>`,
  );
  return {
    subject,
    html,
    text: `Hello ${name},\n\nChoose a new password (link expires in 1 hour):\n${link}\n\nIf you didn't ask for this, ignore this email.`,
  };
}

export type OrderEmailData = {
  orderNo: string;
  kindLabel: string;
  title: string;
  name: string;
  phone: string;
  email: string | null;
  summary: [string, string | null][];
  trackingUrl: string | null;
  adminUrl: string;
};

export function orderToVk(o: OrderEmailData): Email {
  const subject = `New ${o.kindLabel} ${o.orderNo} — ${o.title} from ${o.name}`;
  const details = rows([
    ["Order", o.orderNo],
    ["Name", o.name],
    ["Phone", formatIndianMobile(o.phone)],
    ["Email", o.email],
    ...o.summary,
  ]);
  const html = layout(
    subject,
    `<table role="presentation" cellpadding="0" cellspacing="0">${details}</table><p style="margin:20px 0 0">${button(o.adminUrl, "Open the order")}</p>`,
  );
  const text = `${subject}\n\nPhone: ${formatIndianMobile(o.phone)}\nEmail: ${o.email ?? "-"}\n${o.summary.map(([k, v]) => `${k}: ${v ?? "-"}`).join("\n")}\n\n${o.adminUrl}`;
  return { subject, html, text };
}

function linkBlock(url: string) {
  return `<p style="margin:20px 0 8px">${button(url, "Open my tracking page")}</p>
<p style="font-size:13px;color:#6B5644;margin:0 0 16px">Or copy this link: <a href="${escapeHtml(url)}" style="color:#8A6216">${escapeHtml(url)}</a><br>Anyone with this link can see this order's status, so share it only with people you trust.</p>`;
}

export function orderConfirmation(o: OrderEmailData & { replyTarget: string }): Email {
  const subject = `Your order request ${o.orderNo} is in — ${site.brand}`;
  const html = layout(
    "Thank you — your order request is in",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Hello ${escapeHtml(o.name)}, thank you for your order request. VK will review it and contact you within ${escapeHtml(o.replyTarget)} to confirm the price. No payment is needed now.</p>
<table role="presentation" cellpadding="0" cellspacing="0">${rows([["Order number", o.orderNo], ...o.summary])}</table>
${o.trackingUrl ? linkBlock(o.trackingUrl) : ""}`,
  );
  const text = `Hello ${o.name},\n\nThank you for your order request ${o.orderNo}. VK will contact you within ${o.replyTarget} to confirm the price.\n\n${o.trackingUrl ? `Your private tracking link: ${o.trackingUrl}\n` : ""}`;
  return { subject, html, text };
}

export function orderStatusUpdate(o: {
  orderNo: string;
  name: string;
  title: string;
  statusLabel: string;
  statusDescription: string;
  note: string | null;
  trackingUrl: string | null;
}): Email {
  const subject = `${o.orderNo}: ${o.statusLabel} — ${o.title}`;
  const html = layout(
    `Your order is ${o.statusLabel}`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px">Hello ${escapeHtml(o.name)}, here is an update on your order <strong>${escapeHtml(o.orderNo)}</strong> (${escapeHtml(o.title)}).</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 12px"><strong>${escapeHtml(o.statusLabel)}</strong> — ${escapeHtml(o.statusDescription)}</p>
${o.note ? `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;padding:12px;background:#F6EEE1;border-radius:8px">${escapeHtml(o.note)}</p>` : ""}
${o.trackingUrl ? linkBlock(o.trackingUrl) : ""}`,
  );
  const text = `Hello ${o.name},\n\nYour order ${o.orderNo} (${o.title}) is now ${o.statusLabel}. ${o.statusDescription}\n${o.note ? `\n${o.note}\n` : ""}${o.trackingUrl ? `\nTrack it here: ${o.trackingUrl}\n` : ""}`;
  return { subject, html, text };
}

export function trackingLinkEmail(o: {
  orderNo: string;
  name: string;
  title: string;
  trackingUrl: string;
}): Email {
  const subject = `Your private tracking link for ${o.orderNo}`;
  const html = layout(
    "Your private tracking link",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px">Hello ${escapeHtml(o.name)}, here is the link to follow your order <strong>${escapeHtml(o.orderNo)}</strong> (${escapeHtml(o.title)}). No login needed.</p>${linkBlock(o.trackingUrl)}`,
  );
  return {
    subject,
    html,
    text: `Hello ${o.name},\n\nFollow your order ${o.orderNo} (${o.title}) here:\n${o.trackingUrl}\n\nShare this link only with people you trust.`,
  };
}

export function linkRequestToVk(o: {
  orderNo: string;
  name: string;
  phone: string;
  adminUrl: string;
}): Email {
  const subject = `${o.orderNo}: customer asked for the tracking link again`;
  const html = layout(
    subject,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px">${escapeHtml(o.name)} (${escapeHtml(formatIndianMobile(o.phone))}) asked for the tracking link on the website. This order has no email address, so please send the link on WhatsApp.</p><p>${button(o.adminUrl, "Open the order")}</p>`,
  );
  return {
    subject,
    html,
    text: `${subject}\n\n${o.name} (${formatIndianMobile(o.phone)}) has no email on file. Send the link on WhatsApp:\n${o.adminUrl}`,
  };
}

export function workCompletedToVk(w: {
  employee: string;
  title: string;
  orderNo: string;
  note: string | null;
  adminUrl: string;
}): Email {
  const subject = `${w.orderNo}: ${w.employee} completed “${w.title}”`;
  const html = layout(
    "A job is completed",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px"><strong>${escapeHtml(w.employee)}</strong> marked <strong>${escapeHtml(w.title)}</strong> on order ${escapeHtml(w.orderNo)} as completed.</p>
${w.note ? `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;padding:12px;background:#F6EEE1;border-radius:8px">${escapeHtml(w.note)}</p>` : ""}
<p>${button(w.adminUrl, "Open the order")}</p>`,
  );
  return { subject, html, text: `${subject}\n\n${w.note ?? ""}\n\n${w.adminUrl}` };
}

export type ReceiptData = {
  orderNo: string;
  name: string;
  phone: string;
  email: string | null;
  lines: { label: string; amount: string }[];
  shipping: string;
  total: string;
  trackingUrl: string | null;
  invoiceUrl: string | null;
  adminUrl: string;
};

function receiptTable(r: ReceiptData) {
  return `<table role="presentation" cellpadding="0" cellspacing="0">${rows([...r.lines.map((l): [string, string] => [l.label, l.amount]), ["Shipping", r.shipping], ["Total paid", r.total]])}</table>`;
}

export function orderReceipt(r: ReceiptData): Email {
  const subject = `Payment received — order ${r.orderNo} is confirmed`;
  const html = layout(
    "Payment received — thank you!",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Hello ${escapeHtml(r.name)}, your payment was received and order <strong>${escapeHtml(r.orderNo)}</strong> is confirmed.</p>
${receiptTable(r)}
${r.trackingUrl ? `<p style="margin:20px 0 8px">${button(r.trackingUrl, "Follow your order")}</p>` : ""}
${r.invoiceUrl ? `<p style="font-size:13px;margin:8px 0 0"><a href="${escapeHtml(r.invoiceUrl)}" style="color:#8A6216">View or print your invoice</a></p>` : ""}`,
  );
  const text = `Hello ${r.name},\n\nPayment received — order ${r.orderNo} is confirmed.\n\n${r.lines.map((l) => `${l.label}: ${l.amount}`).join("\n")}\nShipping: ${r.shipping}\nTotal paid: ${r.total}\n\n${r.trackingUrl ? `Follow your order: ${r.trackingUrl}\n` : ""}${r.invoiceUrl ? `Invoice: ${r.invoiceUrl}\n` : ""}`;
  return { subject, html, text };
}

export function orderPaidToVk(r: ReceiptData & { attention?: string | null }): Email {
  const subject = r.attention
    ? `Action needed: payment for ${r.orderNo} — ${r.total} from ${r.name}`
    : `New paid order ${r.orderNo} — ${r.total} from ${r.name}`;
  const warning = r.attention
    ? `<p style="margin:0 0 16px;padding:12px 14px;border-radius:8px;background:#F6DFD9;color:#6E2216;font-weight:600">${escapeHtml(r.attention)}</p>`
    : "";
  const html = layout(
    subject,
    `${warning}${receiptTable(r)}<p style="margin:16px 0 0">${escapeHtml(r.name)} · ${escapeHtml(formatIndianMobile(r.phone))}${r.email ? ` · ${escapeHtml(r.email)}` : ""}</p><p style="margin:20px 0 0">${button(r.adminUrl, "Open the order")}</p>`,
  );
  return {
    subject,
    html,
    text: `${subject}\n\n${r.attention ? `${r.attention}\n\n` : ""}${r.lines.map((l) => `${l.label}: ${l.amount}`).join("\n")}\n\n${r.adminUrl}`,
  };
}
