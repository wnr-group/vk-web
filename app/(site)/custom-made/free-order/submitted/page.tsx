import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container } from "@/components/ui/primitives";
import {
  formatSize,
  joinParts,
  maskEmail,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
} from "@/lib/orders";
import { maskPhone } from "@/lib/phone";
import { siteOrigin } from "@/lib/security/request";
import { trackingUrl } from "@/lib/services/order-shared";
import { getSubmittedOrder } from "@/lib/services/tracking-links";
import { getFreeOrderSettings, getSiteSettings } from "@/lib/services/settings";
import { isTrackingTokenShape } from "@/lib/token";

export const metadata: Metadata = {
  title: "Order request sent",
  robots: { index: false, follow: false },
};

export default function SubmittedPage({
  searchParams,
}: PageProps<"/custom-made/free-order/submitted">) {
  return (
    <Container className="flex justify-center pt-10 pb-[88px] sm:pt-14">
      <div className="flex w-full max-w-[760px] flex-col gap-[22px]">
        <Suspense
          fallback={<div className="h-[520px] animate-pulse rounded-xl bg-line" aria-busy="true" />}
        >
          <Submitted searchParams={searchParams} />
        </Suspense>
      </div>
    </Container>
  );
}

async function Submitted({
  searchParams,
}: {
  searchParams: PageProps<"/custom-made/free-order/submitted">["searchParams"];
}) {
  const sp = await searchParams;
  const token = typeof sp.o === "string" ? sp.o : "";
  const order = isTrackingTokenShape(token) ? await getSubmittedOrder(token) : null;
  const [{ contact }, settings, origin] = await Promise.all([
    getSiteSettings(),
    getFreeOrderSettings(),
    siteOrigin(),
  ]);

  if (!order) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <h1 className="text-[28px]">We couldn&apos;t find this order request</h1>
        <p className="text-muted">
          The link may be incomplete. If you sent a request, you can get your tracking link again.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/track" className={buttonClass({ variant: "gold" })}>
            Re-send my link
          </Link>
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: "whatsapp" })}
          >
            WhatsApp us
          </a>
        </div>
      </Card>
    );
  }

  const url = trackingUrl(origin, token);
  const item = order.items[0];
  const firstName = order.contactName.split(" ")[0];
  const rows: [string, string | null][] = [
    ["Item", item ? joinParts(item.itemType, item.productName) : null],
    ["Size", item ? joinParts(formatSize(item), `qty ${item.quantity}`) : null],
    ["Wood / finish", item ? joinParts(item.wood, item.finish) : null],
    [
      "Files",
      order.attachments.length ? order.attachments.map((a) => a.fileName).join(", ") : null,
    ],
    ["Deliver to", joinParts(order.city, order.pin)],
  ];

  return (
    <>
      <div className="flex flex-col items-center gap-3.5 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success text-white">
          <Icon name="check" size="l" />
        </span>
        <h1 className="text-[30px] sm:text-[38px]">
          Thank you, {firstName} — your order request is in
        </h1>
        <p className="text-[15px] text-muted sm:text-[17px]">
          Order number <strong className="text-espresso">{order.orderNo}</strong>. VK will review
          your request and contact you within {settings.replyTarget} to confirm the price.
        </p>
      </div>

      <Card className="flex flex-col gap-3.5 border-[1.5px] border-gold bg-[#FFF9EE] p-6">
        <div className="flex items-center gap-3">
          <Icon name="link" className="text-gold-text" />
          <h2 className="text-xl">Your private tracking link</h2>
        </div>
        <p className="text-[13px] text-muted">
          Bookmark it or keep the message. Anyone with this link can see this order&apos;s status,
          so share it only with people you trust.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <label htmlFor="tracking-link" className="sr-only">
            Tracking link
          </label>
          <input
            id="tracking-link"
            readOnly
            value={url}
            className="block min-h-11 min-w-0 flex-[1_1_320px] rounded-lg border border-input-line bg-white px-3 font-mono text-sm"
          />
          <CopyButton value={url} />
          <Link href={`/t/${token}`} className={buttonClass({ variant: "gold" })}>
            Open tracking page
          </Link>
        </div>
        <div className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] font-semibold text-success">
          {order.contactEmail && (
            <span className="flex items-center gap-1.5">
              <Icon name="check" size="s" />
              Emailed to {maskEmail(order.contactEmail)}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Icon name="whatsapp" size="s" />
            VK will also WhatsApp it to +91 {maskPhone(order.contactPhone)}
          </span>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg">Your request</h2>
          <Chip tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Chip>
        </div>
        <dl className="m-0 grid grid-cols-[120px_1fr] gap-x-4 gap-y-2.5 px-5 py-[18px] text-sm sm:grid-cols-[160px_1fr]">
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="m-0 break-words">{v}</dd>
              </div>
            ))}
        </dl>
      </Card>

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonClass({ variant: "line" })}>
          Back to home
        </Link>
        <a
          href={contact.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass({ variant: "whatsapp" })}
        >
          <Icon name="whatsapp" size="s" />
          Questions? WhatsApp us
        </a>
      </div>
    </>
  );
}
