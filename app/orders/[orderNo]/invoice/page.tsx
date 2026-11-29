import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/ui/print-button";
import { getCurrentStaff } from "@/lib/auth/staff";
import { formatDate } from "@/lib/dates";
import { formatRupeesExact } from "@/lib/format";
import { ITEM_CATEGORY_LABELS } from "@/lib/orders";
import { paymentMethodLabel } from "@/lib/payments/labels";
import { formatIndianMobile } from "@/lib/phone";
import { getInvoiceOrder, getShopSettings } from "@/lib/services/shop";
import { buildInvoice } from "@/lib/shop";

export const metadata: Metadata = { title: "Tax invoice", robots: { index: false } };

export default function Page(props: PageProps<"/orders/[orderNo]/invoice">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto my-10 h-[900px] max-w-[860px] animate-pulse rounded-xl bg-line" />
      }
    >
      <Invoice {...props} />
    </Suspense>
  );
}

async function Invoice({ params, searchParams }: PageProps<"/orders/[orderNo]/invoice">) {
  const [{ orderNo }, { t }] = await Promise.all([params, searchParams]);
  const order = await getInvoiceOrder(orderNo);
  if (!order || (order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED")) notFound();
  const tokenOk = typeof t === "string" && order.trackingLinks.some((l) => l.token === t);
  if (!tokenOk) {
    const staff = await getCurrentStaff();
    if (staff?.role !== "ADMIN") notFound();
  }

  const current = await getShopSettings();
  const saved = (order.invoiceSeller ?? {}) as Partial<{
    legalName: string;
    gstin: string | null;
    address: string;
    state: string;
    shippingGstRatePct: number;
  }>;
  const shop = {
    legalName: saved.legalName ?? current.legalName,
    gstin: saved.gstin !== undefined ? saved.gstin : current.gstin,
    address: saved.address ?? current.address,
    state: saved.state ?? current.state,
    defaultGstRatePct: saved.shippingGstRatePct ?? current.defaultGstRatePct,
  };
  const sameState = order.deliveryMethod === "PICKUP" || order.state === shop.state;
  const invoice = buildInvoice(
    [
      ...order.items.map((item) => ({
        description: `${item.productName} — ${ITEM_CATEGORY_LABELS[item.category]}${item.polish ? " (with polishing)" : item.category === "SEMI_FURNISHED" ? " (unpolished)" : ""}`,
        hsn: item.hsnCode,
        qty: item.quantity,
        ratePct: item.gstRatePct != null ? Number(item.gstRatePct) : shop.defaultGstRatePct,
        amount: item.lineTotal ?? 0,
      })),
      ...(order.shippingFee
        ? [
            {
              description: "Packing & shipping",
              hsn: null,
              qty: 1,
              ratePct: shop.defaultGstRatePct,
              amount: order.shippingFee,
            },
          ]
        : []),
    ],
    sameState,
  );
  const payment = order.payments[0];
  const cell = "border-b border-line px-3 py-2.5 align-top";

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-10 print:max-w-none print:p-0">
      <div className="flex justify-end print:hidden">
        <PrintButton label="Print / save as PDF" />
      </div>
      <article className="flex flex-col gap-6 rounded-xl border border-line bg-white p-8 text-sm print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-serif text-2xl font-semibold text-wood">{shop.legalName}</span>
            <span className="max-w-[340px] text-muted">{shop.address}</span>
            <span>State: {shop.state}</span>
            {shop.gstin && <span>GSTIN: {shop.gstin}</span>}
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <h1 className="font-serif text-[26px]">Tax invoice</h1>
            <span>
              Invoice no. <strong>{order.orderNo}</strong>
            </span>
            <span>Date: {formatDate(order.paidAt ?? order.createdAt)}</span>
            {order.paymentStatus === "REFUNDED" && (
              <span className="font-semibold text-danger">Refunded</span>
            )}
          </div>
        </header>

        <section className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 rounded-lg bg-linen p-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">
              Bill to
            </span>
            <strong>{order.contactName}</strong>
            <span>{formatIndianMobile(order.contactPhone)}</span>
            {order.contactEmail && <span>{order.contactEmail}</span>}
            {order.gstin && <span>GSTIN: {order.gstin}</span>}
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">
              {order.deliveryMethod === "PICKUP" ? "Delivery" : "Ship to"}
            </span>
            {order.deliveryMethod === "PICKUP" ? (
              <span>Pick-up at workshop</span>
            ) : (
              <>
                <span>{order.addressLine}</span>
                <span>{[order.city, order.pin].filter(Boolean).join(" ")}</span>
                <span>{order.state}</span>
              </>
            )}
            <span className="text-muted">
              Place of supply: {sameState ? shop.state : order.state}
            </span>
          </div>
        </section>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="bg-linen text-xs text-muted">
              <tr>
                <th className={cell}>#</th>
                <th className={cell}>Description</th>
                <th className={cell}>HSN</th>
                <th className={`${cell} text-right`}>Qty</th>
                <th className={`${cell} text-right`}>Taxable value</th>
                {sameState ? (
                  <>
                    <th className={`${cell} text-right`}>CGST</th>
                    <th className={`${cell} text-right`}>SGST</th>
                  </>
                ) : (
                  <th className={`${cell} text-right`}>IGST</th>
                )}
                <th className={`${cell} text-right`}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.rows.map((row, i) => (
                <tr key={i}>
                  <td className={cell}>{i + 1}</td>
                  <td className={cell}>{row.description}</td>
                  <td className={cell}>{row.hsn ?? "—"}</td>
                  <td className={`${cell} text-right`}>{row.qty}</td>
                  <td className={`${cell} text-right`}>{formatRupeesExact(row.taxable)}</td>
                  {sameState ? (
                    <>
                      <td className={`${cell} text-right`}>
                        {formatRupeesExact(row.cgst)}
                        <span className="block text-xs text-muted">{row.ratePct / 2}%</span>
                      </td>
                      <td className={`${cell} text-right`}>
                        {formatRupeesExact(row.sgst)}
                        <span className="block text-xs text-muted">{row.ratePct / 2}%</span>
                      </td>
                    </>
                  ) : (
                    <td className={`${cell} text-right`}>
                      {formatRupeesExact(row.igst)}
                      <span className="block text-xs text-muted">{row.ratePct}%</span>
                    </td>
                  )}
                  <td className={`${cell} text-right font-semibold`}>
                    {formatRupeesExact(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ml-auto flex w-full max-w-[320px] flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-muted">Taxable value</span>
            <span>{formatRupeesExact(invoice.taxable)}</span>
          </div>
          {sameState ? (
            <>
              <div className="flex justify-between">
                <span className="text-muted">CGST</span>
                <span>{formatRupeesExact(invoice.cgst)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">SGST</span>
                <span>{formatRupeesExact(invoice.sgst)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span className="text-muted">IGST</span>
              <span>{formatRupeesExact(invoice.igst)}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between border-t border-line pt-2 text-base font-bold">
            <span>Total (incl. GST)</span>
            <span>{formatRupeesExact(invoice.total)}</span>
          </div>
        </div>

        <footer className="flex flex-col gap-1 border-t border-line pt-4 text-xs text-muted">
          {payment && (
            <span>
              Paid online · {paymentMethodLabel(payment.method)}
              {payment.providerPaymentId ? ` · Payment ID ${payment.providerPaymentId}` : ""}
            </span>
          )}
          <span>This is a computer-generated invoice and needs no signature.</span>
        </footer>
      </article>
    </div>
  );
}
