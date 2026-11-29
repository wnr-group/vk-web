import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container, StepDot } from "@/components/ui/primitives";
import { getSignedInApplicant } from "@/lib/auth/buyer";
import { formatRelative } from "@/lib/dates";
import { getSiteSettings } from "@/lib/services/settings";
import { whatsappWithText } from "@/lib/site";
import { firstName } from "@/lib/wholesale";

export const metadata: Metadata = { title: "Application received", robots: { index: false } };

export default function Page() {
  return (
    <Container className="flex justify-center pt-16 pb-24">
      <Suspense
        fallback={
          <div className="h-[560px] w-full max-w-[680px] animate-pulse rounded-xl bg-line" />
        }
      >
        <Pending />
      </Suspense>
    </Container>
  );
}

async function Pending() {
  const [buyer, { contact }] = await Promise.all([getSignedInApplicant(), getSiteSettings()]);
  const steps = [
    {
      icon: "✓",
      className: "bg-success text-white",
      t: "Application submitted",
      d: buyer ? formatRelative(buyer.createdAt) : "Received",
    },
    {
      icon: "2",
      className: "bg-gold text-espresso",
      t: "VK reviews your details",
      d: "We may call to confirm your business",
    },
    {
      icon: "3",
      className: "bg-[#EFE6D8] text-[#55443A]",
      t: "Approved — log in",
      d: "Browse the wholesale catalogue and send Get Quote requests",
    },
  ];
  return (
    <div className="flex w-full max-w-[680px] flex-col items-center gap-6 text-center">
      <span className="flex size-[72px] items-center justify-center rounded-full bg-chip-warn text-chip-warn-fg">
        <Icon name="clock" size="l" />
      </span>
      <Chip tone="warn">Account status: Pending approval</Chip>
      <h1 className="text-[30px] sm:text-[38px]">
        {buyer
          ? `Thanks, ${firstName(buyer.contactName)} — your application is with VK`
          : "Your application is with VK"}
      </h1>
      <p className="text-[17px] text-muted">
        We review every wholesale account personally, usually within 1 working day. You’ll get an
        email and WhatsApp message
        {buyer ? (
          <>
            {" "}
            at <strong className="text-espresso">{buyer.email}</strong>
          </>
        ) : null}{" "}
        as soon as you’re approved.
      </p>
      <Card className="flex w-full flex-col p-6 text-left">
        {steps.map((s, i) => (
          <div key={s.t} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              <StepDot className={s.className}>{s.icon}</StepDot>
              {i < steps.length - 1 && <span className="min-h-6 w-0.5 flex-1 bg-line" />}
            </div>
            <div className="flex flex-col gap-0.5 pb-[18px]">
              <span className="font-semibold">{s.t}</span>
              <span className="text-sm text-muted">{s.d}</span>
            </div>
          </div>
        ))}
      </Card>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/products" variant="line">
          Browse the public catalogue
        </ButtonLink>
        <ButtonLink
          href={whatsappWithText(
            contact.whatsappHref,
            buyer
              ? `Hello VK, I applied for a wholesale account for ${buyer.businessName}.`
              : "Hello VK, I applied for a wholesale account.",
          )}
          variant="whatsapp"
          target="_blank"
          rel="noopener"
        >
          Need it sooner? WhatsApp VK
        </ButtonLink>
      </div>
    </div>
  );
}
