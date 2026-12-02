import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { getCurrentStaff } from "@/lib/auth/staff";
import { formatDate, formatShortDateTime } from "@/lib/dates";
import { formatRupees } from "@/lib/format";
import {
  balanceDue,
  buildTimeline,
  formatSize,
  joinParts,
  ORDER_KIND_LABELS,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
} from "@/lib/orders";
import { whatsappLink } from "@/lib/phone";
import { getTrackingView } from "@/lib/services/tracking-links";
import { getSiteSettings } from "@/lib/services/settings";
import { logos, site } from "@/lib/site";
import { isTrackingTokenShape } from "@/lib/token";
import { WORK_STATUS_LABELS, WORK_STATUS_TONE, workProgress } from "@/lib/work";
import { Chip } from "@/components/ui/chip";
import type { WorkStatus } from "@prisma/client";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TrackingPage({ params }: PageProps<"/t/[token]">) {
  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Suspense fallback={<Shell logoUrl={null} />}>
        <Tracking params={params} />
      </Suspense>
    </div>
  );
}

function Shell({
  logoUrl,
  children,
  badge = true,
}: {
  logoUrl: string | null;
  children?: ReactNode;
  badge?: boolean;
}) {
  return (
    <>
      <header className="bg-espresso">
        <div className="mx-auto flex w-full max-w-[560px] items-center justify-between px-4 py-3.5">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={site.brand}
              width={logos.dark.width}
              height={logos.dark.height}
              className="block h-[52px] w-auto"
              preload
            />
          ) : (
            <span className="h-[52px]" />
          )}
          {badge && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-on-dark">
              <Icon name="lock" size="s" />
              Private order link
            </span>
          )}
        </div>
      </header>
      {children ?? (
        <div
          className="mx-auto h-[640px] w-full max-w-[560px] animate-pulse p-4"
          aria-busy="true"
        />
      )}
    </>
  );
}

async function Tracking({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  const [{ contact, images }, staff] = await Promise.all([getSiteSettings(), getCurrentStaff()]);
  const order = isTrackingTokenShape(token) ? await getTrackingView(token, !staff) : null;

  if (!order) {
    return (
      <Shell logoUrl={images.footerLogo} badge={false}>
        <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center gap-4 px-6 py-12 text-center">
          <span className="flex size-[72px] items-center justify-center rounded-full bg-[#EFE6D8] text-[#5C4A3A]">
            <Icon name="linkOff" className="size-[34px]" />
          </span>
          <h1 className="text-[26px]">This link is no longer active</h1>
          <p className="text-[15px] text-muted">
            VK has switched off this tracking link, or it was replaced with a new one. For your
            privacy, no order details are shown.
          </p>
          <Card className="mt-2 flex w-full flex-col gap-2.5 p-[18px] text-left">
            <span className="font-semibold">Need your order status?</span>
            <span className="text-[13px] text-muted">
              Message us your order number and we&apos;ll send you a fresh link.
            </span>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "whatsapp", block: true })}
            >
              <Icon name="whatsapp" size="s" />
              WhatsApp VK
            </a>
            <Link href="/track" className={buttonClass({ variant: "line", block: true })}>
              Re-send my link
            </Link>
          </Card>
          <Link href="/" className="mt-auto pt-6 text-[13px] font-semibold text-gold-text">
            Visit VK website
          </Link>
        </main>
      </Shell>
    );
  }

  const item = order.items[0];
  const timeline = buildTimeline(order.status, order.events, order.createdAt);
  const cancelled = order.status === "CANCELLED";
  const currentIndex = timeline.findIndex((s) => s.state === "current");
  const balance = balanceDue(order.quotedPrice, order.advanceReceived);
  const showShipment =
    (order.status === "SHIPPED" || order.status === "DELIVERED") &&
    (order.courierName || order.trackingNumber);
  const waText = `Hello VK, I have a question about my order ${order.orderNo} (${order.title}).`;
  const details: [string, ReactNode][] = (
    [
      ["Size", item ? formatSize(item) : null],
      ["Wood / finish", item ? joinParts(item.wood, item.finish) : null],
      ["Quantity", item ? String(item.quantity) : null],
      [
        "Expected ready",
        order.promisedReadyDate ? (
          <strong key="ready">{formatDate(order.promisedReadyDate)}</strong>
        ) : null,
      ],
      ["Deliver to", joinParts(order.city, order.pin)],
      ["Price", order.quotedPrice != null ? formatRupees(order.quotedPrice) : null],
      [
        "Advance paid",
        order.quotedPrice != null && order.advanceReceived > 0
          ? formatRupees(order.advanceReceived)
          : null,
      ],
      ["Balance due", balance != null && order.advanceReceived > 0 ? formatRupees(balance) : null],
    ] as [string, ReactNode][]
  ).filter(([, v]) => v);

  return (
    <Shell logoUrl={images.footerLogo}>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-5 pb-32">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Hello {order.contactName.split(" ")[0]},</span>
          <h1 className="text-[26px] leading-tight">{order.title}</h1>
          <span className="text-[13px] text-muted">
            Order {order.orderNo} · {ORDER_KIND_LABELS[order.kind]}
          </span>
        </div>

        <section
          aria-label="Current status"
          className="flex flex-col gap-2.5 rounded-[14px] bg-umber p-[18px] text-cream"
        >
          <span className="text-xs font-bold tracking-[0.14em] text-gold-bright uppercase">
            Order status
          </span>
          <span className="font-serif text-[28px] font-semibold">
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          <span className="text-sm text-on-dark">{ORDER_STATUS_DESCRIPTIONS[order.status]}</span>
          {!cancelled && (
            <div className="mt-1 grid grid-cols-6 gap-1" aria-hidden="true">
              {timeline.map((s, i) => (
                <span
                  key={s.status}
                  className={
                    i <= currentIndex
                      ? "h-1.5 rounded-full bg-gold"
                      : "h-1.5 rounded-full bg-white/20"
                  }
                />
              ))}
            </div>
          )}
          <span className="text-xs text-on-dark-muted">
            Last updated {formatShortDateTime(order.statusChangedAt)}
          </span>
        </section>

        {!cancelled && (
          <Card className="flex flex-col gap-1 p-[18px]">
            <h2 className="mb-2.5 text-lg">Order timeline</h2>
            <ol className="m-0 list-none p-0">
              {timeline.map((s, i) => (
                <li
                  key={s.status}
                  className="flex gap-3"
                  aria-current={s.state === "current" ? "step" : undefined}
                >
                  <div className="flex w-6 flex-col items-center">
                    <span
                      className={
                        s.state === "done"
                          ? "flex size-6 items-center justify-center rounded-full bg-success-strong text-xs font-bold text-white"
                          : s.state === "current"
                            ? "flex size-6 items-center justify-center rounded-full bg-gold text-xs font-bold text-espresso"
                            : "flex size-6 items-center justify-center rounded-full border-2 border-pill-line bg-white text-xs font-bold text-muted"
                      }
                    >
                      {s.state === "done" ? "✓" : i + 1}
                    </span>
                    {i < timeline.length - 1 && (
                      <span
                        className={`min-h-[18px] w-0.5 flex-1 ${s.state === "done" ? "bg-success-strong" : "bg-line"}`}
                      />
                    )}
                  </div>
                  <div className="flex flex-col pt-0.5 pb-3.5">
                    <span
                      className={
                        s.state === "current"
                          ? "font-bold"
                          : s.state === "pending"
                            ? "font-medium text-muted"
                            : "font-medium"
                      }
                    >
                      {s.label}
                    </span>
                    <span className="text-xs text-muted">
                      {s.state === "pending"
                        ? "Pending"
                        : s.date
                          ? formatShortDateTime(s.date)
                          : "Done"}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}

        {!cancelled && order.workItems.length > 0 && <WorkStatusCard items={order.workItems} />}

        {order.notes.length > 0 && (
          <Card className="flex flex-col gap-3 p-[18px]">
            <h2 className="text-lg">Notes from VK</h2>
            {order.notes.map((n) => (
              <div key={n.id} className="flex flex-col gap-1 rounded-[10px] bg-sand p-3">
                <span className="text-sm leading-normal whitespace-pre-line">{n.body}</span>
                <span className="text-xs text-muted">{formatShortDateTime(n.createdAt)}</span>
              </div>
            ))}
          </Card>
        )}

        {showShipment && (
          <Card className="flex flex-col gap-2 p-[18px]">
            <h2 className="text-lg">Shipment</h2>
            <dl className="m-0 grid grid-cols-[110px_1fr] gap-x-2.5 gap-y-2 text-sm">
              {order.courierName && (
                <>
                  <dt className="text-muted">Courier</dt>
                  <dd className="m-0">{order.courierName}</dd>
                </>
              )}
              {order.trackingNumber && (
                <>
                  <dt className="text-muted">Tracking no.</dt>
                  <dd className="m-0 font-semibold">{order.trackingNumber}</dd>
                </>
              )}
            </dl>
          </Card>
        )}

        {details.length > 0 && (
          <Card className="p-[18px]">
            <h2 className="mb-2.5 text-lg">Order details</h2>
            <dl className="m-0 grid grid-cols-[110px_1fr] gap-x-2.5 gap-y-2 text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="m-0">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}

        <p className="text-center text-xs leading-normal text-muted">
          This page is read-only and private to you. Please don&apos;t post the link publicly.
        </p>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-card">
        <div className="mx-auto flex w-full max-w-[560px] gap-2.5 px-4 pt-3 pb-5">
          <a
            href={whatsappLink(contact.whatsappHref.replace(/\D/g, ""), waText)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: "whatsapp" }, "flex-1")}
          >
            <Icon name="whatsapp" />
            WhatsApp VK about this order
          </a>
          <a
            href={contact.phoneHref}
            aria-label="Call VK"
            className={buttonClass({ variant: "line" }, "px-3.5")}
          >
            <Icon name="phone" />
          </a>
        </div>
      </div>
    </Shell>
  );
}

function WorkStatusCard({ items }: { items: { id: string; title: string; status: WorkStatus }[] }) {
  const { done, total, percent } = workProgress(items);
  return (
    <Card className="flex flex-col gap-3 p-[18px]">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg">Work status</h2>
        <span className="text-[13px] text-muted">
          {done} of {total} done
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line-soft" aria-hidden="true">
        <div className="h-full bg-success-strong" style={{ width: `${percent}%` }} />
      </div>
      <ul className="m-0 flex list-none flex-col p-0">
        {items.map((w) => (
          <li
            key={w.id}
            className="flex items-center justify-between gap-2.5 border-b border-line-soft py-3 last:border-b-0"
          >
            <span className="text-[15px]">{w.title}</span>
            <Chip tone={WORK_STATUS_TONE[w.status]}>{WORK_STATUS_LABELS[w.status]}</Chip>
          </li>
        ))}
      </ul>
    </Card>
  );
}
