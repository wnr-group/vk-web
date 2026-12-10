import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { HeroVideo } from "@/components/home/hero-video";
import { site } from "@/lib/site";

/** Site image slots the hero draws from (Admin → Content). */
export type HeroMedia = {
  pillarLeft: string | null;
  pillarRight: string | null;
  video: string | null;
  poster: string | null;
};

const at = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

const btn =
  "inline-flex h-12 items-center gap-2.5 rounded-full text-[14.5px] font-medium no-underline transition-[background-color,color,transform,box-shadow] duration-300 hover:-translate-y-0.5 sm:h-[52px]";

/**
 * Home hero from the v4 design ("version L"): the light-graded workshop video plays across the
 * whole background, washed pale in the middle, between two yali pillars, with the name centred.
 * Between xl and 1440px the pillars slide outward so the text keeps the design's width; below lg
 * they are hidden.
 */
export function HomeHero({ media }: { media: HeroMedia }) {
  return (
    <section
      aria-label={site.brand}
      className="relative isolate overflow-hidden bg-[#f3ece0] text-ink [--ph:100%] [--po:0px] lg:h-[520px] xl:[--ph:640px] xl:[--po:max(0px,calc((1440px-100vw)/2))]"
    >
      {media.video && (
        <HeroVideo
          src={media.video}
          poster={media.poster}
          buttonClassName="right-4 bottom-4 lg:right-[220px] lg:bottom-[22px] xl:right-[calc(300px-var(--po))]"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-[2] bg-[radial-gradient(ellipse_38%_52%_at_50%_50%,rgba(248,246,241,.72),rgba(248,246,241,.25)_70%,rgba(248,246,241,0)),linear-gradient(90deg,rgba(243,236,224,.55)_0%,rgba(243,236,224,0)_22%,rgba(243,236,224,0)_78%,rgba(243,236,224,.55)_100%)] max-lg:bg-[radial-gradient(ellipse_70%_60%_at_50%_50%,rgba(248,246,241,.78),rgba(248,246,241,.35)_75%,rgba(248,246,241,.15))]"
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

      <div className="relative z-[2] flex h-full flex-col items-center justify-center px-5 py-20 text-center sm:py-24 lg:px-[220px] lg:py-0 xl:px-[calc(300px-var(--po))]">
        <p
          className="hg-in m-0 flex items-center gap-3.5 text-[10.5px] font-semibold tracking-[.38em] text-gold-text uppercase sm:text-[11.5px]"
          style={at(0.4)}
        >
          <span aria-hidden="true" className="h-px w-6 bg-gold-text sm:w-9" />
          Hand-carved in Tamil Nadu
          <span aria-hidden="true" className="h-px w-6 bg-gold-text sm:w-9" />
        </p>
        <h1
          className="hg-in mt-4 font-serif text-[44px] leading-none font-normal tracking-[-.015em] text-[#3a2416] [text-shadow:0_1px_0_rgba(255,253,249,.6),0_0_30px_rgba(248,246,241,.9)] sm:text-[60px] xl:text-[72px]"
          style={at(0.52)}
        >
          Lakshmi Wood <em className="text-gold-text">Carvings</em>
        </h1>
        <p
          className="hg-in mt-3.5 text-base text-[#3f3a33] [text-shadow:0_0_18px_rgba(248,246,241,.95)] sm:text-lg"
          style={at(0.64)}
        >
          Handcrafted sculptures from Thammampatti
        </p>
        <div className="hg-in mt-7 flex flex-wrap justify-center gap-3" style={at(0.78)}>
          <Link
            href="/products"
            className={`${btn} bg-wood px-7 text-cream hover:bg-espresso hover:text-cream hover:shadow-[0_12px_26px_rgba(73,53,38,.28)]`}
          >
            Explore the collection <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/custom-made/free-order"
            className={`${btn} border border-[rgba(73,53,38,.45)] bg-[rgba(255,253,249,.55)] px-[26px] text-wood backdrop-blur-[6px] hover:bg-wood hover:text-cream`}
          >
            Custom order
          </Link>
        </div>
      </div>
    </section>
  );
}
