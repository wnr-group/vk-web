import { site } from "@/lib/site";

export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

export type Email = { subject: string; html: string; text: string };

export function rows(pairs: [string, string | null | undefined][]) {
  return pairs
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#6B5644;font-size:14px;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;font-size:14px;color:#2B1810">${escapeHtml(v!).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("");
}

export function button(href: string, label: string) {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:#C9973A;color:#2B1810;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:15px">${escapeHtml(label)}</a>`;
}

export function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#FAF4EA;font-family:Inter,Segoe UI,Arial,sans-serif;color:#2B1810">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF4EA;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFDF9;border:1px solid #E6D8C3;border-radius:12px">
<tr><td style="background:#2B1810;border-radius:12px 12px 0 0;padding:18px 24px;color:#F3E3C3;font-family:Georgia,serif;font-size:20px">${escapeHtml(site.brand)}<div style="color:#D9AE5C;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;margin-top:4px">${escapeHtml(site.tagline)}</div></td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;color:#2B1810">${escapeHtml(title)}</h1>${body}</td></tr>
</table></td></tr></table></body></html>`;
}
