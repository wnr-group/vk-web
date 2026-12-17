import Image from "next/image";
import { HeroSlides, type HeroSlide } from "@/components/home/hero-slides";
import { formatRupees } from "@/lib/format";
import { site } from "@/lib/site";

/** Site image slots the hero draws from (Admin → Content). */
export type HeroMedia = {
  pillarLeft: string | null;
  pillarRight: string | null;
  backdrop: string | null;
  /** One photo per slide, in slide order. */
  slides: (string | null)[];
};

/** Slides with a `sku` link to that piece and show its current price. */
const SLIDES = [
  {
    kicker: "Masterpiece · Sculptures",
    title: "Radha Krishna, carved by hand",
    text: "A grand sculpture for the prayer room, finished with care",
    cta: "View this piece",
    sku: "LWC-024",
    collection: "sculptures",
    alt: "Hand-carved Radha Krishna sculpture",
    position: "40% 35%",
  },
  {
    kicker: "Wall mount panels",
    title: "Ganesha, guardian of the home",
    text: "Tall temple-style panels for entrances and pooja rooms",
    cta: "View wall panels",
    sku: null,
    collection: "wood-carved-wall-panels",
    alt: "Tall carved Ganesha wall panel",
    position: "44% 40%",
  },
  {
    kicker: "Wall brackets & others",
    title: "Horse brackets for pillars",
    text: "Traditional corbels that bring a doorway to life",
    cta: "View this piece",
    sku: "LWC-020",
    collection: "wall-brackets-others",
    alt: "Carved wooden horse bracket",
    position: "42% 45%",
  },
];

export const HERO_SKUS = SLIDES.flatMap((s) => s.sku ?? []);

/**
 * Home hero from the v4 design ("option P"): a temple relief behind two yali pillars, with three
 * featured pieces taking turns in a gold-ringed arch. Between xl and 1440px the pillars slide
 * outward so the slides keep the design's width; below lg they are hidden.
 */
export function HomeHero({
  media,
  pieces,
}: {
  media: HeroMedia;
  pieces: { sku: string; slug: string; price: number | null }[];
}) {
  const slides: HeroSlide[] = SLIDES.map((s, i) => {
    const piece = pieces.find((p) => p.sku === s.sku);
    return {
      kicker: s.kicker,
      title: s.title,
      text: s.text,
      // A piece hidden in admin falls back to its collection.
      cta: s.sku && !piece ? "View the collection" : s.cta,
      href: piece ? `/products/${piece.slug}` : `/products?collection=${s.collection}`,
      price: piece?.price ? formatRupees(piece.price) : null,
      image: media.slides[i] ?? null,
      alt: s.alt,
      position: s.position,
    };
  });

  return (
    <section
      aria-label="Featured pieces"
      aria-roledescription="carousel"
      className="hs relative isolate overflow-hidden bg-[#d9c6ab] text-[#fffdf9] [--ph:100%] [--po:0px] lg:h-[540px] xl:[--ph:660px] xl:[--po:max(0px,calc((1440px-100vw)/2))]"
    >
      <h1 className="sr-only">{site.brand}</h1>
      {media.backdrop && (
        <div aria-hidden="true" className="hs-bg absolute inset-0 -z-[4]">
          <Image
            src={media.backdrop}
            alt=""
            fill
            unoptimized
            loading="eager"
            sizes="100vw"
            className="object-cover object-[50%_35%]"
          />
        </div>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-[3] bg-[linear-gradient(180deg,rgba(232,214,190,.3)_0%,rgba(176,138,102,.2)_45%,rgba(52,32,20,.72)_88%,rgba(30,18,10,.9)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(232,214,190,.2)_0%,rgba(120,86,58,.45)_45%,rgba(52,32,20,.85)_75%,rgba(30,18,10,.92)_100%)]"
      />
      <div
        aria-hidden="true"
        className="hs-glow absolute inset-0 -z-[2] bg-[radial-gradient(ellipse_22%_40%_at_64%_46%,rgba(255,226,170,.5),transparent_72%)] max-sm:bg-[radial-gradient(ellipse_70%_32%_at_50%_28%,rgba(255,226,170,.5),transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-[1] bg-[radial-gradient(ellipse_22%_30%_at_36%_46%,rgba(60,36,20,.38),transparent_75%)] max-sm:hidden"
      />
      {media.pillarLeft && (
        <Image
          src={media.pillarLeft}
          alt=""
          aria-hidden="true"
          width={430}
          height={1100}
          loading="eager"
          className="hg-l absolute top-0 left-[calc(var(--po)*-1)] z-[2] h-(--ph) w-auto max-w-none drop-shadow-[16px_8px_22px_rgba(36,21,9,.5)] max-lg:hidden"
        />
      )}
      {media.pillarRight && (
        <Image
          src={media.pillarRight}
          alt=""
          aria-hidden="true"
          width={423}
          height={1100}
          loading="eager"
          className="hg-r absolute top-0 right-[calc(var(--po)*-1)] z-[2] h-(--ph) w-auto max-w-none drop-shadow-[-16px_8px_22px_rgba(36,21,9,.5)] max-lg:hidden"
        />
      )}
      <HeroSlides slides={slides} />
    </section>
  );
}
