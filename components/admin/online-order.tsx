import type { Payment } from "@prisma/client";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Divider } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/dates";
import { formatRupees } from "@/lib/format";
import { ITEM_CATEGORY_LABELS } from "@/lib/orders";
import { paymentMethodLabel } from "@/lib/payments/labels";
import type { OrderDetail } from "@/lib/services/orders";
import { RefundForm } from "./payment-panel";

const PAYMENT_TONE: Record<Payment["status"], ChipTone> = {
  CREATED: "warn",
  PAID: "ok",
  FAILED: "bad",
  REFUNDED: "mute",
};

const PAYMENT_LABEL: Record<Payment["status"], string> = {
  CREATED: "Waiting for payment",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export function OnlineItemsCard({ order, title }: { order: OrderDetail; title: string }) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <h2 className="text-[19px]">{title}</h2>
      {order.items.map((item) => (
        <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 text-sm">
          <div className="flex flex-col">
            <span className="font-semibold">{item.productName}</span>
            <span className="text-xs text-muted">
              {ITEM_CATEGORY_LABELS[item.category]}
              {item.polish != null ? ` · Polish: ${item.polish ? "Yes" : "No"}` : ""} · qty{" "}
              {item.quantity}
              {item.sizeText ? ` · ${item.sizeText}` : ""}
            </span>
          </div>
          <span className="font-semibold">{formatRupees(item.lineTotal ?? 0)}</span>
        </div>
      ))}
      <Divider />
      <div className="flex justify-between text-sm">
        <span className="text-muted">
          {order.deliveryMethod === "PICKUP" ? "Pick-up at workshop" : "Shipping"}
        </span>
        <span>{order.shippingFee ? formatRupees(order.shippingFee) : "Free"}</span>
      </div>
      <div className="flex justify-between font-bold">
        <span>Total</span>
        <span>{formatRupees(order.total)}</span>
      </div>
      {order.deliveryMethod !== "PICKUP" && order.addressLine && (
        <p className="text-sm">
          <span className="text-muted">Ship to: </span>
          {[order.addressLine, order.city, order.state, order.pin].filter(Boolean).join(", ")}
          {order.gstin ? ` · GSTIN ${order.gstin}` : ""}
        </p>
      )}
    </Card>
  );
}

export function PaymentCard({ order }: { order: OrderDetail }) {
  const payment = order.payments[0];
  if (!payment) return null;
  const invoice =
    order.paymentStatus === "PAID" || order.paymentStatus === "REFUNDED"
      ? `/orders/${order.orderNo}/invoice`
      : null;
  return (
    <Card className="flex flex-col gap-2.5 p-5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[19px]">Payment</h2>
        <Chip tone={PAYMENT_TONE[payment.status]}>{PAYMENT_LABEL[payment.status]}</Chip>
      </div>
      <dl className="m-0 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5">
        <dt className="text-muted">Amount</dt>
        <dd className="m-0 font-semibold">{formatRupees(payment.amount)}</dd>
        <dt className="text-muted">Method</dt>
        <dd className="m-0">
          {paymentMethodLabel(payment.method)} ·{" "}
          {payment.provider === "SIMULATOR" ? "Test simulator" : "Razorpay"}
        </dd>
        {payment.providerPaymentId && (
          <>
            <dt className="text-muted">Payment ID</dt>
            <dd className="m-0 font-mono text-xs break-all">{payment.providerPaymentId}</dd>
          </>
        )}
        <dt className="text-muted">Gateway order</dt>
        <dd className="m-0 font-mono text-xs break-all">{payment.providerOrderId}</dd>
        {order.paidAt && (
          <>
            <dt className="text-muted">Paid</dt>
            <dd className="m-0">{formatDateTime(order.paidAt)}</dd>
          </>
        )}
        {payment.failureReason && (
          <>
            <dt className="text-muted">Failure</dt>
            <dd className="m-0 text-danger">{payment.failureReason}</dd>
          </>
        )}
        {payment.refundNote && (
          <>
            <dt className="text-muted">Refund</dt>
            <dd className="m-0">{payment.refundNote}</dd>
          </>
        )}
      </dl>
      {invoice && (
        <Link href={invoice} target="_blank" className="font-semibold">
          Open tax invoice →
        </Link>
      )}
      {payment.status === "PAID" && <RefundForm orderId={order.id} orderNo={order.orderNo} />}
    </Card>
  );
}
