import type { Metadata } from "next";
import Link from "next/link";
import { FreeOrderForm } from "@/components/site/free-order-form";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { Container, StepDot } from "@/components/ui/primitives";
import { getFreeOrderSettings, getSiteSettings } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Free Order — tell us what to make",
  description:
    "Share your idea, drawing or size. VK reviews it, confirms the price with you, and sends a private link so you can follow every stage.",
};

const NEXT_STEPS = [
  { t: "Order received", d: "You get a confirmation and your private tracking link." },
  { t: "VK reviews & quotes", d: "We call or WhatsApp you to confirm price and timeline." },
  { t: "Work begins", d: "Our craftsmen start; status updates appear on your link." },
  { t: "Ready & shipped", d: "Packed and delivered to your address." },
];

export default async function FreeOrderPage() {
  const [settings, { contact }] = await Promise.all([getFreeOrderSettings(), getSiteSettings()]);

  return (
    <Container className="flex flex-col gap-6 pt-6 pb-[88px] sm:pt-8">
      <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
        <Link href="/custom-made" className="text-gold-text">
          Custom-Made
        </Link>{" "}
        / Free Order
      </nav>
      <div className="flex max-w-[720px] flex-col gap-2">
        <Chip tone="purple" className="self-start">
          Category 3 · Free Order
        </Chip>
        <h1 className="text-[32px] sm:text-[42px]">Tell us what to make</h1>
        <p className="text-[15px] text-muted sm:text-[17px]">
          Share your idea, drawing or size. VK reviews it, confirms the price with you, and sends a
          private link so you can follow every stage.
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-7">
        <FreeOrderForm
          options={{
            kinds: settings.kinds,
            woods: settings.woods,
            finishes: settings.finishes,
            budgets: settings.budgets,
            formMessage: settings.formMessage,
          }}
        />

        <aside className="flex flex-[1_1_300px] flex-col gap-4 max-sm:hidden">
          <Card className="flex flex-col gap-3.5 p-[22px]">
            <h2 className="text-[19px]">What happens next</h2>
            {NEXT_STEPS.map((s, i) => (
              <div key={s.t} className="flex gap-3">
                <StepDot className="bg-[#F4E3BF] text-[#6A480C]">{i + 1}</StepDot>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">{s.t}</span>
                  <span className="text-[13px] text-muted">{s.d}</span>
                </div>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-2.5 bg-sand-2 p-5">
            <span className="font-semibold">Not sure what to write?</span>
            <span className="text-[13px] text-muted">
              Send a photo on WhatsApp and we will fill the form with you.
            </span>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "whatsapp", size: "sm" }, "self-start")}
            >
              <Icon name="whatsapp" size="s" />
              WhatsApp VK
            </a>
          </Card>
        </aside>
      </div>
    </Container>
  );
}
