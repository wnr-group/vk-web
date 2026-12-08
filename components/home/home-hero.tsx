import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { HeroVideo } from "@/components/home/hero-video";
import { formatRupees } from "@/lib/format";
import { site } from "@/lib/site";

/** Site image slots the hero draws from (Admin → Content). */
export type HeroMedia = {
  relief: string | null;
  pillarLeft: string | null;
  pillarRight: string | null;
  video: string | null;
  poster: string | null;
  feature: string | null;
};

/** The piece shown leaning against the video, with its price tag. */
export type HeroFeature = { href: string; label: string; alt: string; price: number | null };

const at = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

const btn =
  "inline-flex h-12 items-center gap-2.5 rounded-full text-[14.5px] font-medium no-underline transition-[background-color,color,transform,box-shadow] duration-300 hover:-translate-y-0.5";

/**
 * Home hero from the v4 design ("option J"): a faded carved panel between two yali pillars, the
 * name on the left and the workshop video on the right. Between xl and 1440px the pillars slide
 * outward so the text keeps the design's width; below xl the content stacks.
 */
export function HomeHero({ media, feature }: { media: HeroMedia; feature: HeroFeature | null }) {
  return (
    <section
      aria-label={site.brand}
      className="relative isolate overflow-hidden bg-[#f3ece0] text-ink [--ph:100%] [--po:0px] xl:h-[520px] xl:[--ph:640px] xl:[--po:max(0px,calc((1440px-100vw)/2))]"
    >
      {media.relief && (
        <div
          aria-hidden="true"
          className="hg-relief absolute inset-0 -z-[3] opacity-50"
          style={{ "--hero-relief": `url("${media.relief}")` } as CSSProperties}
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-[2] bg-[radial-gradient(ellipse_46%_60%_at_50%_48%,rgba(248,246,241,.92),rgba(248,246,241,.55)_70%,rgba(243,236,224,.2))]"
      />
      {media.pillarLeft && (
        <Image
          src={media.pillarLeft}
          alt=""
          aria-hidden="true"
          width={430}
          height={1100}
          priority
          className="hg-l absolute top-0 left-[calc(var(--po)*-1)] z-[1] h-(--ph) w-auto max-w-none drop-shadow-[14px_10px_22px_rgba(60,36,18,.35)] max-lg:hidden"
        />
      )}
      {media.pillarRight && (
        <Image
          src={media.pillarRight}
          alt=""
          aria-hidden="true"
          width={423}
          height={1100}
          priority
          className="hg-r absolute top-0 right-[calc(var(--po)*-1)] z-[1] h-(--ph) w-auto max-w-none drop-shadow-[-14px_10px_22px_rgba(60,36,18,.35)] max-lg:hidden"
        />
      )}

      <div className="relative z-[2] flex flex-col items-center gap-9 px-5 py-14 text-center sm:py-16 lg:py-20 xl:grid xl:h-full xl:grid-cols-[1fr_470px] xl:items-center xl:gap-10 xl:py-0 xl:pr-[calc(290px-var(--po))] xl:pl-[calc(256px-var(--po))] xl:text-left">
        <div>
          <p
            className="hg-in m-0 flex items-center justify-center gap-3 text-[11px] font-medium tracking-[.36em] text-gold-text uppercase xl:justify-start"
            style={at(0.3)}
          >
            <span aria-hidden="true" className="h-px w-[34px] bg-gold-text" />
            Hand-carved in Tamil Nadu
          </p>
          <h1
            className="hg-in mt-3 font-serif text-[42px] leading-[1.02] font-normal tracking-[-.015em] text-wood sm:text-[52px]"
            style={at(0.42)}
          >
            Lakshmi Wood <em className="text-gold-text">Carvings</em>
          </h1>
          <p className="hg-in mt-2.5 text-[15.5px] leading-[1.6] text-muted" style={at(0.52)}>
            Handcrafted sculptures from Thammampatti
          </p>
          <div
            className="hg-in mt-[22px] flex flex-wrap justify-center gap-2.5 xl:justify-start"
            style={at(0.62)}
          >
            <Link
              href="/products"
              className={`${btn} bg-wood px-6 text-cream hover:bg-espresso hover:text-cream hover:shadow-[0_12px_26px_rgba(73,53,38,.28)]`}
            >
              Explore the collection <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/custom-made/free-order"
              className={`${btn} border border-[rgba(73,53,38,.35)] px-[22px] text-wood hover:bg-wood hover:text-cream`}
            >
              Custom order
            </Link>
          </div>
        </div>

        <div className="hj-col shrink-0 [--s:.68] min-[420px]:[--s:.8] sm:[--s:1]">
          <div className="hj-stage text-left">
            <div className="hj-v">
              {media.video && <HeroVideo src={media.video} poster={media.poster} />}
              <span className="hj-live">
                <i aria-hidden="true" />
                Inside the workshop
              </span>
            </div>
            {feature && media.feature && (
              <>
                <Link href={feature.href} className="hj-card">
                  <span>
                    <Image
                      src={media.feature}
                      alt={feature.alt}
                      fill
                      sizes="104px"
                      className="object-cover object-[40%_35%]"
                    />
                  </span>
                </Link>
                <Link href={feature.href} className="hj-tag no-underline" tabIndex={-1}>
                  <span>{feature.label}</span>
                  {feature.price != null && <b>{formatRupees(feature.price)}</b>}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
