import type { Metadata } from "next";
import Link from "next/link";
import { ResendLinkForm } from "@/components/site/resend-link-form";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container, Kicker } from "@/components/ui/primitives";
import { ORDER_STAGES, ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/orders";
import { getSiteSettings } from "@/lib/services/settings";
import { getDemoTrackingToken } from "@/lib/services/tracking-links";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Every VK order has its own private tracking link. Lost yours? Re-send it here.",
};

export default async function TrackPage() {
  const [{ contact }, demoToken] = await Promise.all([getSiteSettings(), getDemoTrackingToken()]);
  return (
    <Container className="flex flex-wrap items-start gap-10 pt-10 pb-[88px] sm:pt-14">
      <div className="flex flex-[1_1_480px] flex-col gap-[22px]">
        <Kicker>Track Order</Kicker>
        <h1 className="text-[34px] leading-tight sm:text-[44px]">
          Your order has its own private link
        </h1>
        <p className="text-[15px] text-muted sm:text-[17px]">
          When you place an order, we send you a personal link on WhatsApp and email. Open it any
          time to see work status and order status — no login, no app.
        </p>
        <Card className="flex flex-col gap-3.5 p-[22px]">
          <span className="font-bold">What you&apos;ll see on your link</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {ORDER_STAGES.map((s, i) => (
              <span key={s} className="flex items-center gap-1.5">
                {i > 0 && (
                  <span className="text-muted" aria-hidden="true">
                    →
                  </span>
                )}
                <Chip tone={ORDER_STATUS_TONE[s]}>{ORDER_STATUS_LABELS[s]}</Chip>
              </span>
            ))}
          </div>
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-[18px] text-[15px]">
            <li>Progress of the work on your piece</li>
            <li>Notes from VK, with the last-updated date</li>
            <li>A WhatsApp button to talk to us directly</li>
          </ul>
        </Card>
        <div className="flex items-center gap-3 text-[13px] text-muted">
          <Icon name="lock" className="text-gold-text" />
          Each link is long, random and read-only. It shows only your order and VK can switch it off
          at any time.
        </div>
      </div>

      <div className="flex flex-[1_1_400px] flex-col gap-4">
        <ResendLinkForm />
        <Card className="flex flex-wrap items-center gap-3.5 p-5">
          <span className="flex-[1_1_200px] text-[13px]">
            Still stuck? Message us with your name and we&apos;ll help.
          </span>
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: "whatsapp", size: "sm" })}
          >
            <Icon name="whatsapp" size="s" />
            WhatsApp VK
          </a>
        </Card>
        {demoToken && (
          <Link href={`/t/${demoToken}`} className="text-sm font-semibold text-gold-text">
            See an example tracking page →
          </Link>
        )}
      </div>
    </Container>
  );
}
