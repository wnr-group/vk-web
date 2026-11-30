import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import type { Copy } from "@/lib/copy";
import type { Contact, Stats } from "@/lib/validation/settings";
import { GoldLine } from "./section-heading";
import { CountUp } from "./count-up";
import { Emphasis } from "./emphasis";

const WHY_ICONS = [
  "M32 10l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L23 17l6-1zM14 54v-4a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v4M32 38a6 6 0 1 0 0-12",
  "M32 30a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM18 54v-6a10 10 0 0 1 10-10h8a10 10 0 0 1 10 10v6M44 10l8 8M48 6l8 8-6 6-8-8z",
  "M32 54c-12 0-20-9-20-22a20 20 0 0 1 40 0M32 46c-8 0-13-6-13-14a13 13 0 0 1 26 0M32 38c-3 0-6-3-6-6a6 6 0 0 1 12 0c0 8-2 14-6 18",
  "M14 50l20-20M30 26l8-8 8 8-8 8zM46 18l6-6M10 54l6-6M38 34l4 4M22 42l-4 4",
  "M10 40h44v10H10zM14 30h36v10H14zM20 40v10M44 40v10M32 30V18M28 14c2-4 6-6 8-4s0 6-4 8",
];

export function MasteryBand({
  stats,
  imageUrl,
  copy,
}: {
  stats: Stats;
  imageUrl: string | null;
  copy: Copy;
}) {
  return (
    <section className="rv rv-z pt-14" aria-labelledby="mastery-title">
      <div className="relative h-[360px] overflow-hidden bg-smoke sm:h-[330px]">
        {imageUrl && (
          <Image
            src={imageUrl}
            alt="Craftsmen carving in the workshop"
            fill
            sizes="(min-width: 640px) 62vw, 100vw"
            className="animate-pan object-cover sm:left-auto! sm:w-[62%]!"
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#3A3530_45%,rgba(58,53,48,.4))] sm:bg-[linear-gradient(90deg,#3A3530_38%,rgba(58,53,48,.55)_55%,rgba(58,53,48,0)_75%)]" />
        <div className="relative flex h-full max-w-[520px] flex-col justify-end gap-3.5 px-6 pb-8 text-center text-card sm:justify-center sm:px-[60px] sm:pb-0">
          <h2 id="mastery-title" className="font-sans text-[28px] font-semibold sm:text-[32px]">
            <CountUp value={stats.years} /> Years of Mastery
          </h2>
          <p className="font-serif text-lg leading-[1.35] sm:text-[23px]">
            {copy["home.mastery.text"]}
          </p>
        </div>
      </div>
    </section>
  );
}

export function WhyChooseUs({ stats, copy }: { stats: Stats; copy: Copy }) {
  return (
    <section aria-labelledby="why-title">
      <h2
        id="why-title"
        className="rv bg-white pt-[26px] pb-2 text-center font-sans text-[15px] font-normal"
      >
        Why Choose Us?
      </h2>
      <div className="rv bg-ivory px-4 py-9 sm:px-10">
        <ul className="rv-grid mx-auto grid max-w-[980px] grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {WHY_ICONS.map((icon, i) => (
            <li key={icon} className="rv group flex flex-col items-center gap-3 text-center">
              <span className="flex size-[100px] items-center justify-center rounded-full transition-[background-color,transform,box-shadow] duration-[350ms] group-hover:-translate-y-1.5 group-hover:bg-[#F6E9D4] group-hover:shadow-[0_12px_24px_rgba(201,151,58,.18)]">
                <svg
                  viewBox="0 0 64 64"
                  width="64"
                  height="64"
                  fill="none"
                  stroke="#C9973A"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="why-icon transition-transform duration-400 group-hover:-translate-y-1 group-hover:scale-[1.06]"
                >
                  <path d={icon} />
                </svg>
              </span>
              <span className="text-sm leading-[1.35] font-semibold whitespace-pre-line">
                {copy[`home.why.${i + 1}`]
                  .replace("{years}", stats.years)
                  .replace("{craftsmen}", stats.craftsmen)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Wave({ flip }: { flip?: boolean }) {
  return (
    <div aria-hidden="true" className="overflow-hidden bg-ivory leading-none">
      {flip ? (
        <svg
          viewBox="0 0 2880 60"
          preserveAspectRatio="none"
          className="block h-[60px] w-[200%] animate-wave"
          style={{ animationDirection: "reverse" }}
        >
          <path
            d="M0 0 L2880 0 L2880 30 C 2520 60 1800 0 1440 30 C 1080 60 360 0 0 30 Z"
            fill="#F6E3D3"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 2880 80"
          preserveAspectRatio="none"
          className="block h-[60px] w-[200%] animate-wave sm:h-20"
        >
          <path
            d="M0 40 C 360 0 1080 80 1440 40 C 1800 0 2520 80 2880 40 L2880 80 L0 80 Z"
            fill="#F6E3D3"
          />
        </svg>
      )}
    </div>
  );
}

export function BuyDirectBand({ copy }: { copy: Copy }) {
  return (
    <>
      <Wave />
      <section className="rv bg-blush px-4 pt-2 pb-12 text-center sm:px-10">
        <h2 className="text-[22px] font-semibold text-rust">{copy["home.buyDirect.title"]}</h2>
        <p className="mx-auto mt-3 max-w-[860px] text-[15px] leading-relaxed">
          <Emphasis text={copy["home.buyDirect.text"]} />
        </p>
      </section>
      <Wave flip />
    </>
  );
}

export function OurPromise({ copy }: { copy: Copy }) {
  return (
    <section
      className="rv mx-auto max-w-[1280px] px-4 pt-10 pb-2 text-center sm:px-10"
      aria-labelledby="promise-title"
    >
      <h2 id="promise-title" className="text-[28px] font-medium">
        Our promise
      </h2>
      <GoldLine center className="mt-3 mb-[26px]" />
      <ul className="flex flex-wrap justify-center gap-[18px]">
        {[1, 2, 3, 4]
          .map((n) => ({
            t: copy[`home.promise.${n}.title`],
            s: copy[`home.promise.${n}.text`],
          }))
          .map((b) => (
            <li
              key={b.t}
              className="relative flex min-w-[190px] flex-col items-center gap-1 overflow-hidden rounded-lg border border-line-soft bg-white px-[22px] py-[18px] transition-[transform,box-shadow,border-color] duration-[350ms] before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:scale-x-0 before:bg-gold before:transition-transform before:duration-[450ms] hover:-translate-y-1.5 hover:border-highlight-line hover:shadow-[0_16px_30px_rgba(43,24,16,.12)] hover:before:scale-x-100"
            >
              <strong className="font-serif text-xl font-semibold text-wood">{b.t}</strong>
              <span className="text-[13px] text-muted">{b.s}</span>
            </li>
          ))}
      </ul>
    </section>
  );
}

export function CustomOrderCta({
  contact,
  imageUrl,
  copy,
}: {
  contact: Contact;
  imageUrl: string | null;
  copy: Copy;
}) {
  return (
    <section className="rv mx-auto max-w-[1280px] px-4 py-16 sm:px-10">
      <div className="flex flex-wrap overflow-hidden rounded-2xl border border-line-soft bg-white">
        <div className="relative h-[260px] min-w-0 flex-[1_1_420px] sm:h-[340px]">
          {imageUrl && (
            <Image
              src={imageUrl}
              alt="Custom carved pooja doors"
              fill
              sizes="(min-width: 900px) 50vw, 100vw"
              className="object-cover"
            />
          )}
        </div>
        <div className="flex flex-[1_1_420px] flex-col justify-center gap-3.5 p-7 sm:p-11">
          <span className="text-xs font-semibold tracking-[0.2em] text-gold-text">
            {copy["home.cta.kicker"]}
          </span>
          <h2 className="text-[28px] font-medium sm:text-[32px]">{copy["home.cta.title"]}</h2>
          <p className="text-muted">{copy["home.cta.text"]}</p>
          <div className="mt-1.5 flex flex-wrap gap-3">
            <ButtonLink href="/custom-made/free-order" variant="dark">
              Start a custom order
            </ButtonLink>
            <a
              href={contact.whatsappHref}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line-strong bg-white px-5 text-[15px] font-semibold text-espresso no-underline hover:border-wood"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
