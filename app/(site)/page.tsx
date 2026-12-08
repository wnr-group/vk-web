import Image from "next/image";
import Link from "next/link";
import { CollectionTabs, type CollectionTab } from "@/components/home/collection-tabs";
import { DeityArches, type Deity } from "@/components/home/deity-arches";
import { HomeFaq } from "@/components/home/home-faq";
import { ParallaxImage } from "@/components/home/parallax-image";
import { PremiumCarousel } from "@/components/home/premium-carousel";
import { WordMarquee } from "@/components/home/word-marquee";
import { CountUp } from "@/components/site/count-up";
import { HomeHero } from "@/components/home/home-hero";
import { site } from "@/lib/site";
import { catalogueImageKey, HERO_FEATURE, HOME_DEITIES } from "@/lib/design-media";
import { mediaUrl } from "@/lib/media";
import {
  countCatalogue,
  getProductBySlug,
  getProductsByTag,
  listProducts,
} from "@/lib/services/catalog";
import { getFaqs } from "@/lib/services/content";
import { getSiteSettings } from "@/lib/services/settings";

const kicker = "m-0 text-[11.2px] font-medium tracking-[.38em] uppercase";
const h2 = "m-0 font-serif text-[40px] leading-[1.05] tracking-[-.025em] text-wood sm:text-6xl";
const wrap = "mx-auto max-w-[1272px] px-4 sm:px-6";
const delay = (s: number) => ({ "--d": `${s.toFixed(2)}s` }) as React.CSSProperties;

const DEITIES: Deity[] = HOME_DEITIES.map((d) => ({
  name: d.name,
  href: d.href,
  image: mediaUrl(catalogueImageKey(d.piece, 1))!,
}));

const TABS: { label: string; collection?: string }[] = [
  { label: "All" },
  { label: "Sculptures", collection: "sculptures" },
  { label: "Wall Brackets", collection: "wall-brackets-others" },
  { label: "Wall Panels", collection: "wood-carved-wall-panels" },
  { label: "Masterpieces", collection: "all-products" },
  { label: "Premium Sculptures", collection: "large-size-statues" },
  { label: "Under ₹10,000", collection: "under-10-000" },
];

const WHY = [
  {
    n: "01",
    t: "Entirely by hand",
    d: "No machines, no shortcuts. Every curve is shaped with traditional chisels and gouges by a single artisan.",
    p: "M14 4l6 6-9 9H5v-6zM12 6l6 6",
  },
  {
    n: "02",
    t: "Solid, seasoned wood",
    d: "Responsibly sourced timber, naturally seasoned so each piece resists cracking and ages beautifully.",
    p: "M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l8-8",
  },
  {
    n: "03",
    t: "Checked at every stage",
    d: "Inspected through six stages of making, from the first rough cut to the final hand polish.",
    p: "M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6zM9 12l2 2 4-4",
  },
  {
    n: "04",
    t: "Delivered with care",
    d: "Wrapped, crated and tracked all the way to your door, with updates you can follow online.",
    p: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  },
];

const REVIEWS = [
  [
    "The detail on the lotus petals is extraordinary. It feels like a piece with a soul, and the polish is flawless.",
    "Ananya R.",
    "Bengaluru · Lakshmi statue",
  ],
  [
    "Following each stage of the carving made the wait a joy. The statue arrived perfectly packed and looks even better in person.",
    "Vikram S.",
    "Mumbai · Ganesha",
  ],
  [
    "Warm, responsive service from start to finish. The veena and the swan are carved with such care.",
    "Meera K.",
    "Chennai · Saraswati statue",
  ],
  [
    "Solid wood, great weight, beautiful grain. Exactly the heirloom piece we wanted for our prayer room.",
    "Rahul D.",
    "Delhi · Hanuman",
  ],
  [
    "The expression on the face is so gentle. Our guests ask about it every time they visit.",
    "Priya N.",
    "Hyderabad · Krishna",
  ],
  [
    "A calm, meditative piece. The finish brings out the grain beautifully and it suits our living room perfectly.",
    "Arjun M.",
    "Pune · Buddha",
  ],
  [
    "I sent reference photos and the artisans matched them closely. Truly handmade, and you can see it.",
    "Kavya P.",
    "Kochi · Ganesha",
  ],
  [
    "Delivery was careful and tracked all the way. The statue is a stunning centrepiece for Diwali.",
    "Sanjay T.",
    "Jaipur · Lakshmi statue",
  ],
] as const;

export default async function HomePage() {
  const [settings, featured, faqs, premium, total, tabRows] = await Promise.all([
    getSiteSettings(),
    getProductBySlug(HERO_FEATURE.slug),
    getFaqs("HOME"),
    getProductsByTag("premium", 6),
    countCatalogue(),
    Promise.all(TABS.map((t) => listProducts({ tag: t.collection, pageSize: 12 }))),
  ]);
  const tabs: CollectionTab[] = TABS.map((t, i) => ({
    label: t.label,
    href: t.collection ? `/products?collection=${t.collection}` : "/products",
    total: t.collection ? tabRows[i]!.total : total,
    items: tabRows[i]!.items,
  })).filter((t) => t.items.length > 0);
  const instagram = settings.social.instagram;
  const handle = instagram ? `@${instagram.replace(/\/+$/, "").split("/").pop()}` : null;

  return (
    <div className="overflow-x-clip bg-cream">
      <HomeHero
        media={{
          relief: settings.images.heroRelief,
          pillarLeft: settings.images.heroPillarLeft,
          pillarRight: settings.images.heroPillarRight,
          video: settings.images.heroVideo,
          poster: settings.images.heroPoster,
          feature: settings.images.heroFeature,
        }}
        feature={
          featured && {
            href: `/products/${featured.slug}`,
            label: HERO_FEATURE.label,
            alt: HERO_FEATURE.alt,
            price: featured.price,
          }
        }
      />

      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,#f3e9d8,transparent_80%)] py-20 lg:pt-[124px] lg:pb-[92px]">
        <div className={wrap}>
          <div className="rv text-center">
            <p className={`${kicker} text-gold`}>Divine collection</p>
            <h2 className={`${h2} mt-3.5`}>
              Shop by <em className="text-gold">deity</em>
            </h2>
            <Diamond />
            <p className="mx-auto max-w-[400px] text-[15px] leading-[1.7] text-muted">
              Each sacred form is carved by hand from a single block of seasoned wood.
            </p>
          </div>
          <DeityArches deities={DEITIES} />
        </div>
      </section>

      {premium.length > 0 && (
        <section className="relative overflow-hidden bg-gold-soft bg-[radial-gradient(ellipse_60%_70%_at_100%_0%,rgba(255,253,249,.7),transparent_60%),radial-gradient(ellipse_50%_60%_at_0%_100%,rgba(199,167,122,.28),transparent_70%)] py-24 text-wood lg:pt-[156px] lg:pb-[116px]">
          <div className={wrap}>
            <PremiumCarousel items={premium} />
          </div>
        </section>
      )}

      {tabs.length > 0 && (
        <section id="collection" className="relative bg-card py-24 lg:pt-[140px] lg:pb-[120px]">
          <div className={wrap}>
            <div className="rv text-center">
              <p className={`${kicker} text-gold-text`}>Our collections</p>
              <h2 className={`${h2} mt-[18px] lg:text-[72px] lg:leading-none`}>
                The Complete <em className="text-gold-text">Collection</em>
              </h2>
              <p className="mx-auto mt-[22px] max-w-[520px] text-[15px] leading-[1.7] text-muted">
                Every piece is carved by hand from solid wood. Browse deities, apsaras and wall art,
                or see the whole range.
              </p>
            </div>
            <CollectionTabs tabs={tabs} />
          </div>
        </section>
      )}

      <section className="relative overflow-hidden bg-cocoa bg-[radial-gradient(ellipse_55%_45%_at_100%_0%,rgba(120,72,36,.45),transparent_70%),radial-gradient(ellipse_45%_40%_at_0%_100%,rgba(120,60,28,.4),transparent_70%)] pt-24 text-cream lg:pt-[156px]">
        <div className={`${wrap} grid gap-14 lg:grid-cols-[5fr_7fr] lg:gap-20`}>
          <div>
            <div className="rv">
              <p className={`${kicker} flex items-center gap-3.5 text-gold`}>
                <span aria-hidden="true" className="h-px w-9 bg-gold" />
                Why choose us · Since {site.since}
              </p>
              <h2 className={`${h2} mt-[26px] text-cream sm:text-[68px] sm:leading-[.98]`}>
                Crafted with <em className="text-gold">devotion</em>, made to last
              </h2>
              <p className="mt-[26px] max-w-[420px] text-[15px] leading-[1.75] text-cream/72">
                A wooden deity is more than decoration. It is a lifetime companion for your home, so
                since {site.since} we have carved every piece the slow way, the right way.
              </p>
            </div>
            <div className="rv relative mt-12 max-w-[448px]">
              <span
                aria-hidden="true"
                className="absolute top-4 -right-4 -bottom-4 left-4 rounded-t-full border border-gold/50"
              />
              {settings.images.homeCraft ? (
                <ParallaxImage
                  src={settings.images.homeCraft}
                  alt="A craftsman in a Mysore workshop hand-carving a wooden deity"
                  position="50% 30%"
                  sizes="(min-width: 1024px) 448px, 90vw"
                  className="relative aspect-[448/620] overflow-hidden rounded-t-full bg-espresso"
                />
              ) : (
                <div className="relative aspect-[448/620] rounded-t-full bg-espresso" />
              )}
              <div
                className="rvp absolute bottom-10 -left-3 flex flex-col gap-1 border border-gold/60 bg-cocoa px-[18px] py-3.5"
                style={delay(0.35)}
              >
                <span className="font-serif text-[28px] leading-none text-gold-light">
                  1 artisan
                </span>
                <span className="text-[9.5px] tracking-[.26em] text-cream/70">
                  ONE PIECE, START TO FINISH
                </span>
              </div>
            </div>
          </div>
          <div>
            <ol className="border-t border-cream/15">
              {WHY.map((w, i) => (
                <li
                  key={w.n}
                  className="rv group flex items-start gap-5 border-b border-cream/15 py-8 sm:gap-8 sm:py-10"
                  style={delay(i * 0.1)}
                >
                  <span className="w-11 shrink-0 font-serif text-4xl leading-none text-brass transition-colors duration-[400ms] group-hover:text-gold-light sm:w-14 sm:text-[46px]">
                    {w.n}
                  </span>
                  <span className="flex flex-1 flex-col gap-3">
                    <span className="font-serif text-[26px] leading-[1.1] sm:text-3xl">{w.t}</span>
                    <span className="max-w-[460px] text-[15px] leading-[1.7] text-cream/68">
                      {w.d}
                    </span>
                  </span>
                  <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full border border-gold/50 text-gold transition-[background-color,color,border-color,transform] duration-[400ms] group-hover:-rotate-12 group-hover:border-gold group-hover:bg-gold group-hover:text-cocoa max-sm:hidden">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={w.p} />
                    </svg>
                  </span>
                </li>
              ))}
            </ol>
            <Link
              href="/track"
              className="rv mt-9 inline-flex gap-2.5 text-[11.5px] font-medium tracking-[.26em] text-gold no-underline hover:text-gold-light sm:ml-[88px]"
            >
              TRACK AN ORDER <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className={`${wrap} mt-20 lg:mt-[110px]`}>
          <div className="grid grid-cols-3 border-t border-gold/30 py-14 text-center lg:pt-[72px] lg:pb-24">
            {[
              ["100%", "HAND CARVED"],
              ["6", "STAGES OF CRAFT"],
              ["1", "ARTISAN PER PIECE"],
            ].map(([v, l], i) => (
              <div key={l} className="rv flex flex-col gap-4" style={delay(i * 0.12)}>
                <span className="font-serif text-5xl leading-none text-gold-bright sm:text-[84px]">
                  <CountUp value={v!} />
                </span>
                <span className="text-[9px] tracking-[.3em] text-cream/72 sm:text-[11px]">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WordMarquee />

      <section className="overflow-hidden bg-cream py-24 lg:pt-[124px] lg:pb-[110px]">
        <div className={`${wrap} rv text-center`}>
          <p className={`${kicker} text-gold-text`}>Kind words</p>
          <h2 className={`${h2} mt-4`}>
            What Our <em className="text-gold-text">Customers</em> Say
          </h2>
          <GoldRule />
        </div>
        <div className="reviews-row mt-14 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] py-2.5 pb-10">
          <div className="reviews-track flex w-max gap-6">
            {[...REVIEWS, ...REVIEWS].map(([q, n, c], i) => (
              <figure
                key={i}
                aria-hidden={i >= REVIEWS.length || undefined}
                className="m-0 flex w-[300px] shrink-0 flex-col gap-[18px] bg-card px-8 pt-[30px] pb-7 shadow-[0_20px_44px_rgba(73,53,38,.09)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1.5 hover:shadow-[0_30px_50px_rgba(73,53,38,.14)] sm:w-[368px]"
              >
                <span className="flex items-start justify-between">
                  <span
                    aria-label="5 out of 5 stars"
                    className="text-[15px] tracking-[3px] text-gold"
                  >
                    ★★★★★
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-serif text-[64px] leading-[.55] text-gold/55"
                  >
                    ”
                  </span>
                </span>
                <blockquote className="m-0 min-h-[76px] text-[15px] leading-[1.7] text-ink/80">
                  {q}
                </blockquote>
                <figcaption className="flex items-center gap-3 border-t border-line pt-[18px]">
                  <span className="flex size-9 items-center justify-center rounded-full bg-wood font-serif text-[17px] text-cream">
                    {n[0]}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[13.5px] font-semibold text-ink">{n}</span>
                    <span className="text-[11.5px] text-faint">{c}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-card py-24 lg:pt-[140px] lg:pb-[120px]">
        <div className={wrap}>
          <div className="rv flex flex-col items-center text-center">
            <span className="relative flex size-[60px] items-center justify-center rounded-full border border-gold text-wood">
              <span
                aria-hidden="true"
                className="ping-ring absolute inset-0 rounded-full border border-gold"
              />
              <InstagramIcon className="size-5" />
            </span>
            <p className={`${kicker} mt-[26px] text-gold-text`}>Follow along</p>
            <h2 className={`${h2} mt-4`}>
              Visit Our <em className="text-gold-text">Instagram</em> Profile
            </h2>
            <GoldRule />
            {instagram && handle && (
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 border-b border-gold pb-0.5 font-serif text-[22px] text-wood no-underline"
              >
                {handle}
              </a>
            )}
            <p className="mx-auto mt-[18px] max-w-[440px] text-[14.5px] leading-[1.7] text-muted">
              Watch the chisel at work, see new pieces leave the workshop, and follow every
              commission as it takes shape.
            </p>
          </div>
          <ul className="mt-14 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:grid-rows-[272px_272px]">
            <Reel
              className="row-span-2 max-lg:h-[420px]"
              video={settings.images.homeReel1 ?? undefined}
              title="From shavings to sacred"
              handle={handle}
              href={instagram}
            />
            <Reel
              className="h-[200px] lg:h-auto"
              image={settings.images.homeInstagram1 ?? undefined}
              alt="Heirloom mandir"
              href={instagram}
              d={0.08}
            />
            <Reel
              className="h-[200px] lg:h-auto"
              image={settings.images.homeInstagram2 ?? undefined}
              alt="Celestial apsara"
              href={instagram}
              d={0.16}
            />
            <Reel
              className="row-span-2 max-lg:h-[420px]"
              video={settings.images.homeReel2 ?? undefined}
              title="Every angle, up close"
              handle={handle}
              href={instagram}
              d={0.24}
            />
            <Reel
              className="col-span-2 h-[220px] lg:h-auto"
              image={settings.images.homeInstagram3 ?? undefined}
              alt="Temple scene wall mount"
              href={instagram}
              d={0.32}
            />
          </ul>
          {instagram && (
            <div className="mt-11 flex justify-center">
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-wood px-7 text-sm font-medium text-cream no-underline shadow-[0_14px_30px_rgba(73,53,38,.25)] transition-[background-color,transform] duration-300 hover:-translate-y-px hover:bg-espresso"
              >
                <InstagramIcon className="size-4" />
                Follow us on Instagram ↗
              </a>
            </div>
          )}
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="relative overflow-clip bg-gradient-to-b from-sand to-oat py-20 text-wood lg:pt-24 lg:pb-[100px]">
          <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[7fr_5fr] lg:gap-[72px]`}>
            <div className="rv">
              <h2 className="mb-[30px] font-serif text-[26px] leading-tight tracking-[.14em] text-wood uppercase sm:text-4xl sm:leading-10">
                Frequently asked questions
              </h2>
              <HomeFaq items={faqs} />
              <div className="flex flex-wrap gap-8 border-t border-wood/16 pt-7">
                <Link
                  href="/track"
                  className="inline-flex gap-2.5 text-[13px] font-semibold text-wood no-underline"
                >
                  Already ordered? Track your piece <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/custom-made/free-order"
                  className="inline-flex gap-2.5 text-[13px] font-semibold text-gold-text no-underline"
                >
                  Start a custom order <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
            <div className="rv flex justify-center" style={delay(0.15)}>
              <div className="relative aspect-[380/476] w-full max-w-[380px] overflow-hidden rounded-t-full rounded-b border-[1.5px] border-gold shadow-[0_30px_60px_rgba(73,53,38,.22)]">
                {settings.images.homeFaq && (
                  <Image
                    src={settings.images.homeFaq}
                    alt="A woodcarver shaping the face of a wooden deity"
                    fill
                    sizes="380px"
                    className="object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Diamond() {
  return (
    <div aria-hidden="true" className="my-5 flex items-center justify-center gap-2.5">
      <span className="rvl h-px w-11 origin-right bg-gold" />
      <span className="size-[5px] rotate-45 bg-gold" />
      <span className="rvl h-px w-11 origin-left bg-gold" />
    </div>
  );
}

function GoldRule() {
  return (
    <span
      aria-hidden="true"
      className="rvl mx-auto mt-[22px] h-px w-16 bg-gradient-to-r from-transparent via-gold to-transparent"
    />
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </svg>
  );
}

function Reel({
  className,
  video,
  image,
  alt,
  title,
  handle,
  href,
  d = 0,
}: {
  className?: string;
  video?: string;
  image?: string;
  alt?: string;
  title?: string;
  handle?: string | null;
  href?: string;
  d?: number;
}) {
  const body = (
    <>
      {video ? (
        <video
          src={video}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={title ? `Reel: ${title}` : undefined}
          className="size-full object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]"
        />
      ) : (
        image && (
          <Image
            src={image}
            alt={alt ?? ""}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]"
          />
        )
      )}
      {video && (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(23,15,8,.75))]"
          />
          <span className="absolute top-4 left-4 rounded-full bg-card/92 px-2.5 py-[5px] text-[9.5px] font-semibold tracking-[.2em] text-wood">
            ▶ REEL
          </span>
          <span className="absolute bottom-5 left-5 flex translate-y-1 flex-col gap-1 transition-transform duration-500 group-hover:translate-y-0">
            <span className="font-serif text-2xl">{title}</span>
            {handle && (
              <span className="text-[9.5px] tracking-[.22em] text-cream/75 uppercase">
                {handle}
              </span>
            )}
          </span>
        </>
      )}
    </>
  );
  const cls = "group relative block size-full overflow-hidden bg-espresso text-cream no-underline";
  return (
    <li className={`rvs ${className ?? ""}`} style={delay(d)}>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
          {body}
        </a>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}
