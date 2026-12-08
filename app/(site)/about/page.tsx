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
        <div className="rv flex flex-[1_1_460px] flex-col gap-[18px]">
          <Kicker>About VK · Since {site.since}</Kicker>
          <h1 className="text-[40px] leading-[1.08] sm:text-[55px]">
            Wood, worked by hand —{" "}
            <span className="text-gold-text">crafted for a better tomorrow</span>
          </h1>
          <p className="text-lg text-muted">
            Since {site.since}, from our workshop in Chennai, {site.brand} has supplied quality
            plywood and created hand-carved doors, panels and pooja mandirs. Every piece is shaped
            by skilled craftsmen and finished to last for generations.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/products">See our work</ButtonLink>
            <ButtonLink href="/contact" variant="line">
              Visit the workshop
            </ButtonLink>
          </div>
        </div>
        <figure
          className="rv m-0 flex min-w-0 flex-[1_1_420px] flex-col gap-2"
          style={{ "--d": ".15s" } as React.CSSProperties}
        >
          <div className="relative h-[300px] overflow-hidden rounded-xl shadow-[0_24px_50px_rgba(73,53,38,.18)] sm:h-[420px]">
            {images.aboutHero && (
              <Image
                src={images.aboutHero}
                alt="A South Indian craftsman in a Mysore workshop hand-carving a wooden deity"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover object-[50%_32%]"
              />
            )}
          </div>
          <figcaption className="text-[11px] text-faint">
            Photo: “Birth of the Gods” by ideowl, CC BY 2.0
          </figcaption>
        </figure>
      </Container>

      <section className="border-y border-line bg-card py-8">
        <Container className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {facts.map((f) => (
            <div key={f.l} className="flex flex-col gap-1">
              <span className="font-serif text-[39px] text-wood">{f.v}</span>
              <span className="text-[13px] text-muted">{f.l}</span>
            </div>
          ))}
        </Container>
      </section>

      <Container className="flex flex-col gap-8 pt-20">
        <div className="rv flex max-w-[640px] flex-col gap-2">
          <Kicker>Craftsmanship</Kicker>
          <h2 className="text-[39px]">From board to finished carving</h2>
        </div>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {craft.map((c) => (
            <li
              key={c.n}
              className="rv flex flex-col gap-3"
              style={{ "--d": `${(c.n - 1) * 0.08}s` } as React.CSSProperties}
            >
              <div className="relative h-[200px] overflow-hidden rounded-[10px] bg-linen">
                {images[c.slot] && (
                  <Image
                    src={images[c.slot]!}
                    alt={c.t}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(.22,1,.36,1)] hover:scale-105"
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
        <div className="rv flex flex-[1_1_320px] flex-col gap-2.5">
          <Kicker>Why customers trust VK</Kicker>
          <h2 className="text-[39px]">What you can count on</h2>
          <p className="text-muted">
            Whether you buy one carved panel or a truckload of plywood, the promise is the same.
          </p>
        </div>
        <div className="grid flex-[2_1_560px] gap-4 sm:grid-cols-2">
          {trust.map((t) => (
            <Card key={t.t} className="rv flex gap-3.5 p-[22px]">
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

      <section className="bg-wood py-14">
        <Container className="flex flex-wrap items-center justify-between gap-5">
          <h2 className="rv max-w-[620px] text-[28px] text-on-dark sm:text-[34px]">
            Have a design in mind? We will build it — and you can watch every stage.
          </h2>
          <div className="flex flex-wrap gap-3">
            <ButtonLink
              href="/custom-made/free-order"
              variant="onDark"
              className="!border-gold !bg-gold !text-cocoa hover:!bg-cream"
            >
              Place a Custom Order
            </ButtonLink>
            <a
              href={contact.whatsappHref}
              className="inline-flex min-h-11 items-center rounded-full border border-cream/60 bg-[rgba(58,38,24,.5)] px-6 text-sm font-medium text-cream no-underline transition-colors duration-300 hover:bg-cream hover:text-espresso"
            >
              WhatsApp us
            </a>
          </div>
        </Container>
      </section>
    </>
  );
}
