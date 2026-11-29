import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { Container, Kicker } from "@/components/ui/primitives";
import { getCopy } from "@/lib/services/copy";
import { getSiteSettings } from "@/lib/services/settings";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: `${site.brand} — plywood and hand-carved woodwork from our workshop in Chennai.`,
};

const CRAFT_SLOTS = ["aboutStep1", "aboutStep2", "aboutStep3", "aboutStep4"] as const;

export default async function AboutPage() {
  const [{ stats, contact, images }, copy] = await Promise.all([getSiteSettings(), getCopy()]);
  const craft = CRAFT_SLOTS.map((slot, i) => ({
    n: i + 1,
    slot,
    t: copy[`about.craft.${i + 1}.title`],
    s: copy[`about.craft.${i + 1}.text`],
  }));
  const trust = [1, 2, 3, 4].map((n) => ({
    t: copy[`about.trust.${n}.title`],
    s: copy[`about.trust.${n}.text`],
  }));
  const facts = [
    { v: `${stats.years} yrs`, l: "in plywood & carving" },
    { v: stats.craftsmen, l: "skilled craftsmen" },
    { v: stats.piecesDelivered, l: "pieces delivered" },
    { v: stats.wholesalePartners, l: "wholesale partners" },
  ];

  return (
    <>
      <Container className="flex flex-wrap items-center gap-12 py-12 sm:py-16">
        <div className="flex flex-[1_1_460px] flex-col gap-[18px]">
          <Kicker>About VK</Kicker>
          <h1 className="text-[36px] leading-[1.08] sm:text-5xl">
            Wood, worked by hand —{" "}
            <span className="text-gold-text">crafted for a better tomorrow</span>
          </h1>
          <p className="text-lg text-muted">
            From our workshop in Chennai, {site.brand} supplies quality plywood and creates
            hand-carved doors, panels and pooja mandirs. Every piece is shaped by skilled craftsmen
            and finished to last for generations.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/products">See our work</ButtonLink>
            <ButtonLink href="/contact" variant="line">
              Visit the workshop
            </ButtonLink>
          </div>
        </div>
        <div className="relative h-[300px] min-w-0 flex-[1_1_420px] overflow-hidden rounded-xl sm:h-[420px]">
          {images.aboutHero && (
            <Image
              src={images.aboutHero}
              alt="Craftsman carving wood in the workshop"
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          )}
        </div>
      </Container>

      <section className="border-y border-line bg-card py-8">
        <Container className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {facts.map((f) => (
            <div key={f.l} className="flex flex-col gap-1">
              <span className="font-serif text-[34px] font-bold text-wood">{f.v}</span>
              <span className="text-[13px] text-muted">{f.l}</span>
            </div>
          ))}
        </Container>
      </section>

      <Container className="flex flex-col gap-8 pt-20">
        <div className="flex max-w-[640px] flex-col gap-2">
          <Kicker>Craftsmanship</Kicker>
          <h2 className="text-[34px]">From board to finished carving</h2>
        </div>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {craft.map((c) => (
            <li key={c.n} className="flex flex-col gap-3">
              <div className="relative h-[200px] overflow-hidden rounded-[10px] bg-linen">
                {images[c.slot] && (
                  <Image
                    src={images[c.slot]!}
                    alt={c.t}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-cover"
                  />
                )}
              </div>
              <Kicker>Step {c.n}</Kicker>
              <span className="text-lg font-semibold">{c.t}</span>
              <span className="text-[15px] leading-relaxed text-muted">{c.s}</span>
            </li>
          ))}
        </ol>
      </Container>

      <Container className="flex flex-wrap gap-10 pt-[88px] pb-24">
        <div className="flex flex-[1_1_320px] flex-col gap-2.5">
          <Kicker>Why customers trust VK</Kicker>
          <h2 className="text-[34px]">What you can count on</h2>
          <p className="text-muted">
            Whether you buy one carved panel or a truckload of plywood, the promise is the same.
          </p>
        </div>
        <div className="grid flex-[2_1_560px] gap-4 sm:grid-cols-2">
          {trust.map((t) => (
            <Card key={t.t} className="flex gap-3.5 p-[22px]">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-chip-gold text-chip-gold-fg">
                <Icon name="check" />
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-semibold">{t.t}</span>
                <span className="text-[13px] leading-[1.55] text-muted">{t.s}</span>
              </div>
            </Card>
          ))}
        </div>
      </Container>

      <section className="bg-umber py-14">
        <Container className="flex flex-wrap items-center justify-between gap-5">
          <h2 className="max-w-[620px] text-[26px] text-on-dark-strong sm:text-[30px]">
            Have a design in mind? We will build it — and you can watch every stage.
          </h2>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/custom-made/free-order">Place a Custom Order</ButtonLink>
            <a
              href={contact.whatsappHref}
              className="inline-flex min-h-11 items-center rounded-lg border border-gold px-5 text-[15px] font-semibold text-on-dark-strong no-underline hover:bg-white/5 hover:text-white"
            >
              WhatsApp us
            </a>
          </div>
        </Container>
      </section>
    </>
  );
}
