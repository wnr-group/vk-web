import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PendingPayment } from "@/components/shop/pending-payment";
import { ClearCart } from "@/components/shop/clear-cart";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container, Divider, PhotoPlaceholder } from "@/components/ui/primitives";
import { formatRupees } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import { paymentMethodLabel } from "@/lib/payments/labels";
import { getConfirmedOrder, getShopSettings } from "@/lib/services/shop";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/checkout/confirmed">) {
  return (
    <Container className="flex justify-center pt-14 pb-[88px]">
      <Suspense
        fallback={
          <div className="h-[600px] w-full max-w-[820px] animate-pulse rounded-xl bg-line" />
        }
      >
        <Confirmed searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function days(n: number) {
  return `${n} working day${n === 1 ? "" : "s"}`;
}

async function Confirmed({
  searchParams,
}: {
  searchParams: PageProps<"/checkout/confirmed">["searchParams"];
}) {
  const { o } = await searchParams;
  const token = typeof o === "string" ? o : "";
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const [order, shop] = await Promise.all([getConfirmedOrder(token), getShopSettings()]);
  if (!order) notFound();
  const awaitingLateCapture = order.paymentStatus === "FAILED" && order.payments.some((p) => p.signature);
  if (order.paymentStatus === "PENDING" || awaitingLateCapture)
    return <PendingPayment orderNo={order.orderNo} />;
  if (order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED")
    redirect("/checkout?failed=1");

  const refunded = order.paymentStatus === "REFUNDED";
  const awaitingDispatch = !refunded && !["SHIPPED", "DELIVERED", "CANCELLED"].includes(order.status);
  const payment = order.payments[0];
  const firstName = order.contactName.split(" ")[0];
  const furnished = order.items.filter((i) => i.category === "FURNISHED");
  const semi = order.items.filter((i) => i.category === "SEMI_FURNISHED");
  const furnishedDays = Math.max(0, ...furnished.map((i) => i.product?.dispatchDays ?? 3));
  const semiDays = Math.max(
    0,
    ...semi.map(
      (i) =>
        (i.product?.dispatchDays ?? 3) + (i.polish ? (i.product?.semiPolishExtraDays ?? 0) : 0),
    ),
  );
  const semiPolished = semi.some((i) => i.polish);

  return (
    <div className="flex w-full max-w-[820px] flex-col gap-[22px]">
      <ClearCart orderNo={order.orderNo} />
      <div className="flex flex-col items-center gap-3.5 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success text-white">
          <Icon name="check" size="l" />
        </span>
        {refunded ? (
          <>
            <h1 className="text-[30px] sm:text-[38px]">Payment refunded</h1>
            <p className="text-[17px] text-muted">
              VK has recorded a refund for order <strong>{order.orderNo}</strong>.
            </p>
          </>
        ) : order.status === "CANCELLED" ? (
          <>
            <h1 className="text-[30px] sm:text-[38px]">
              Payment received — we’ll contact you, {firstName}
            </h1>
            <p className="text-[17px] text-muted">
              Order <strong className="text-espresso">{order.orderNo}</strong> could not be
              confirmed because the hold on it had ended. VK will call or WhatsApp you today to
              confirm a replacement or refund your payment in full.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-[30px] sm:text-[38px]">
              Payment received — thank you, {firstName}!
            </h1>
            <p className="text-[17px] text-muted">
              Order <strong className="text-espresso">{order.orderNo}</strong> is confirmed. A
              receipt and your private tracking link are on their way by WhatsApp and email.
            </p>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Chip tone={order.paymentStatus === "PAID" ? "ok" : "mute"}>
            Payment: {order.paymentStatus === "PAID" ? "Paid" : "Refunded"} ·{" "}
            {paymentMethodLabel(payment?.method)}
          </Chip>
          <Chip tone="info">Order: {ORDER_STATUS_LABELS[order.status]}</Chip>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border-[1.5px] border-gold bg-[#FFF9EE] p-[22px]">
        <div className="flex flex-[1_1_300px] flex-col gap-1">
          <span className="text-[17px] font-bold">Follow your order anytime</span>
          <span className="text-sm text-muted">
            Your private link shows packing, dispatch and delivery — no login needed.
          </span>
        </div>
        <ButtonLink href={`/t/${token}`}>Open tracking page</ButtonLink>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-[18px]">
        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-3.5 font-bold">Items</div>
          <div className="flex flex-col gap-3.5 px-5 py-4">
            {order.items.map((item) => {
              const image = mediaUrl(item.product?.images[0]?.storageKey);
              return (
                <div key={item.id} className="flex items-center gap-3">
                  {image ? (
                    <Image
                      src={image}
                      alt={item.productName ?? ""}
                      width={52}
                      height={52}
                      className="size-[52px] flex-none rounded-lg object-cover"
                    />
                  ) : (
                    <PhotoPlaceholder className="size-[52px] flex-none rounded-lg">
                      {" "}
                    </PhotoPlaceholder>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold">{item.productName}</span>
                    <span className="text-xs text-muted">
                      {item.category === "FURNISHED"
                        ? `Furnished · qty ${item.quantity}`
                        : `Semi-Furnished · Polish: ${item.polish ? "Yes" : "No"}${item.quantity > 1 ? ` · qty ${item.quantity}` : ""}`}
                    </span>
                  </div>
                  <span className="text-sm">{formatRupees(item.lineTotal ?? 0)}</span>
                </div>
              );
            })}
            <div className="flex justify-between text-sm">
              <span className="text-muted">
                {order.deliveryMethod === "PICKUP" ? "Pick-up at workshop" : "Shipping (crated)"}
              </span>
              <span>{order.shippingFee ? formatRupees(order.shippingFee) : "Free"}</span>
            </div>
            <Divider />
            <div className="flex justify-between font-bold">
              <span>Total paid</span>
              <span>{formatRupees(order.total)}</span>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-3.5 font-bold">Delivery</div>
          <dl className="m-0 grid grid-cols-[110px_1fr] gap-x-3 gap-y-2.5 px-5 py-4 text-sm">
            {order.deliveryMethod === "PICKUP" ? (
              <>
                <dt className="text-muted">Pick up at</dt>
                <dd className="m-0 leading-normal">
                  {shop.address}
                  <br />
                  <span className="text-muted">{shop.pickupNote}</span>
                </dd>
              </>
            ) : (
              <>
                <dt className="text-muted">Ship to</dt>
                <dd className="m-0 leading-normal">
                  {order.contactName}
                  <br />
                  {order.addressLine}
                  <br />
                  {[order.city, order.pin].filter(Boolean).join(" ")}
                </dd>
              </>
            )}
            {awaitingDispatch && furnished.length > 0 && (
              <>
                <dt className="text-muted">Furnished</dt>
                <dd className="m-0">Dispatch in {days(furnishedDays)}</dd>
              </>
            )}
            {awaitingDispatch && semi.length > 0 && (
              <>
                <dt className="text-muted">Semi-Furnished</dt>
                <dd className="m-0">
                  {semiPolished ? "Polishing, then dispatch" : "Dispatch"} in {semiDays}–
                  {semiDays + 1} days
                </dd>
              </>
            )}
            {payment?.providerPaymentId && (
              <>
                <dt className="text-muted">Payment ID</dt>
                <dd className="m-0 font-mono text-[13px] break-all">{payment.providerPaymentId}</dd>
              </>
            )}
          </dl>
        </Card>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink
          href={`/orders/${order.orderNo}/invoice?t=${token}`}
          variant="line"
          target="_blank"
        >
          <Icon name="download" size="s" />
          Download invoice (PDF)
        </ButtonLink>
        <ButtonLink href="/" variant="dark">
          Continue shopping
        </ButtonLink>
      </div>
    </div>
  );
}
