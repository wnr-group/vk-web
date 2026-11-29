import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonClass, type ButtonVariant } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { Container, Kicker, PhotoPlaceholder, StepDot } from "@/components/ui/primitives";
import { getFaqs } from "@/lib/services/content";
import { getCopy } from "@/lib/services/copy";
import { getSiteSettings, type SiteImages } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Custom-Made",
  description:
    "Three ways to own a VK piece: Furnished (ready to ship), Semi-Furnished (polish optional) and Free Order (your own design).",
};

type CategoryCard = {
  n: number;
  name: string;
  image: keyof SiteImages;
  tag: string;
  tone: ChipTone;
  means: string;
  price: string;
  choose: string;
  how: string;
  href: string;
  cta: string;
  variant: ButtonVariant;
};

const CATEGORIES = [
  {
    n: 1,
    id: "furnished",
    image: "customFurnished",
    tone: "ok",
    href: "/custom-made/furnished",
    variant: "dark",
  },
  {
    n: 2,
    id: "semi",
    image: "customSemi",
    tone: "gold",
    href: "/custom-made/semi-furnished",
    variant: "dark",
  },
  {
    n: 3,
    id: "free",
    image: "customFree",
    tone: "purple",
    href: "/custom-made/free-order",
    variant: "gold",
  },
] as const;

export default async function CustomMadePage() {
  const [{ images }, faqs, copy] = await Promise.all([
    getSiteSettings(),
    getFaqs("CUSTOM_MADE"),
    getCopy(),
  ]);
  const categories: CategoryCard[] = CATEGORIES.map((c) => ({
    ...c,
    name: copy[`custom.${c.id}.name`],
    tag: copy[`custom.${c.id}.tag`],
    means: copy[`custom.${c.id}.means`],
    price: copy[`custom.${c.id}.price`],
    choose: copy[`custom.${c.id}.choose`],
    how: copy[`custom.${c.id}.how`],
    cta: copy[`custom.${c.id}.cta`],
  }));
  const steps = [1, 2, 3, 4, 5].map((n) => ({
    t: copy[`custom.step.${n}.title`],
    d: copy[`custom.step.${n}.text`],
  }));

  return (
    <>
      <section className="border-b border-line bg-sand-2 pt-12 pb-10 sm:pt-14 sm:pb-12">
        <Container className="flex flex-col items-center gap-3 text-center">
          <Kicker>Custom-Made</Kicker>
          <h1 className="max-w-[760px] text-[34px] leading-[1.1] sm:text-[46px]">
            {copy["custom.hero.title"]}
          </h1>
          <p className="max-w-[640px] text-[15px] text-muted sm:text-[17px]">
            {copy["custom.hero.text"]}
          </p>
        </Container>
      </section>

      <Container className="grid gap-[22px] pt-12 sm:grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        {categories.map((c) => {
          const src = images[c.image];
          return (
            <Card key={c.n} className="flex flex-col overflow-hidden">
              {src ? (
                <div className="relative h-[220px]">
                  <Image
                    src={src}
                    alt={`${c.name} example`}
                    fill
                    sizes="(min-width: 1024px) 400px, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : (
                <PhotoPlaceholder className="h-[220px]">{c.name}</PhotoPlaceholder>
              )}
              <div className="flex flex-1 flex-col gap-3.5 p-6">
                <div className="flex items-center justify-between">
                  <Kicker>Category {c.n}</Kicker>
                  <Chip tone={c.tone}>{c.tag}</Chip>
                </div>
                <h2 className="text-[28px]">{c.name}</h2>
                <p className="text-muted">{c.means}</p>
                <dl className="m-0 grid grid-cols-[110px_1fr] gap-x-3 gap-y-2.5 border-y border-line-soft py-3.5 text-sm">
                  <dt className="text-muted">Pricing</dt>
                  <dd className="m-0 font-semibold">{c.price}</dd>
                  <dt className="text-muted">You choose</dt>
                  <dd className="m-0">{c.choose}</dd>
                  <dt className="text-muted">How to order</dt>
                  <dd className="m-0">{c.how}</dd>
                </dl>
                <Link href={c.href} className={buttonClass({ variant: c.variant }, "mt-auto")}>
                  {c.cta}
                </Link>
              </div>
            </Card>
          );
        })}
      </Container>

      <Container className="flex flex-col gap-6 pt-[72px]">
        <div className="flex flex-col gap-2">
          <Kicker>Free Order</Kicker>
          <h2 className="text-[28px] sm:text-[32px]">How a fully custom order works</h2>
        </div>
        <ol className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          {steps.map((s, i) => {
            const gold = i % 2 === 0;
            return (
              <li
                key={s.t}
                className={`flex flex-col gap-2.5 rounded-xl border border-t-4 border-line bg-card p-5 ${gold ? "border-t-gold" : "border-t-wood"}`}
              >
                <StepDot className={gold ? "bg-gold text-espresso" : "bg-wood text-cream"}>
                  {i + 1}
                </StepDot>
                <span className="font-bold">{s.t}</span>
                <span className="text-[13px] leading-[1.55] text-muted">{s.d}</span>
              </li>
            );
          })}
        </ol>
      </Container>

      {faqs.length > 0 && (
        <Container className="flex flex-wrap gap-8 pt-[72px] pb-[88px]">
          <div className="flex-[1_1_300px]">
            <Kicker>Questions</Kicker>
            <h2 className="mt-2 text-[28px] sm:text-[30px]">Before you order</h2>
          </div>
          <div className="flex flex-[2_1_560px] flex-col gap-2.5">
            {faqs.map((f, i) => (
              <details
                key={f.id}
                name="custom-faq"
                open={i === 0}
                className="group overflow-hidden rounded-xl border border-line bg-card"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-[18px] text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <span aria-hidden="true" className="text-xl text-gold-text">
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <p className="px-5 pb-[18px] text-[15px] text-muted">{f.answer}</p>
              </details>
            ))}
          </div>
        </Container>
      )}
    </>
  );
}
