import { FaqList } from "@/components/site/faq-list";
import { HeroSlider } from "@/components/site/hero-slider";
import { NewsletterPopup } from "@/components/site/newsletter-popup";
import {
  BuyDirectBand,
  CustomOrderCta,
  MasteryBand,
  OurPromise,
  WhyChooseUs,
} from "@/components/site/home-sections";
import { HomeTiles } from "@/components/site/home-tiles";
import { Mandala } from "@/components/site/mandala";
import { ProductGrid } from "@/components/site/product-card";
import { RevealOnScroll } from "@/components/site/reveal-on-scroll";
import { GoldDivider, SectionHeading } from "@/components/site/section-heading";
import { StoryCard } from "@/components/site/story-card";
import { getNewArrivals, getProductsByCategories, getProductsByTag } from "@/lib/services/catalog";
import { getBanners, getFaqs } from "@/lib/services/content";
import { getCopy } from "@/lib/services/copy";
import { getSiteSettings } from "@/lib/services/settings";
import { listPublishedStories } from "@/lib/services/stories";

export default async function HomePage() {
  const [settings, copy] = await Promise.all([getSiteSettings(), getCopy()]);
  const [slides, tiles, arrivals, premium, faqs, rows, stories] = await Promise.all([
    getBanners("HOME_HERO"),
    getBanners("HOME_TILE"),
    getNewArrivals(8),
    getProductsByTag("premium", 4),
    getFaqs("HOME"),
    Promise.all(
      settings.homeRows.map(async (row) => ({
        ...row,
        products: await getProductsByCategories(row.categorySlugs, 4),
      })),
    ),
    listPublishedStories(3),
  ]);

  return (
    <div className="overflow-x-clip bg-ivory">
      <RevealOnScroll />
      <HeroSlider slides={slides} />
      <HomeTiles tiles={tiles} />

      {arrivals.length > 0 && (
        <section
          className="rv relative mx-auto max-w-[1280px] px-4 pt-16 pb-6 sm:px-10"
          aria-labelledby="arrivals-title"
        >
          <Mandala size={440} speed={0.06} opacity={0.13} style={{ left: -250, top: -30 }} />
          <SectionHeading id="arrivals-title" title="New Arrivals" href="/products?sort=newest" />
          <ProductGrid products={arrivals} />
        </section>
      )}

      <MasteryBand stats={settings.stats} imageUrl={settings.images.masteryBand} copy={copy} />
      <WhyChooseUs stats={settings.stats} copy={copy} />

      {premium.length > 0 && (
        <>
          <GoldDivider className="pt-10" />
          <section
            className="rv relative mx-auto max-w-[1280px] px-4 pt-8 pb-14 sm:px-10"
            aria-labelledby="premium-title"
          >
            <Mandala size={460} speed={-0.05} opacity={0.12} style={{ right: -260, top: 10 }} />
            <SectionHeading
              id="premium-title"
              title="Premium Collection"
              href="/products?tag=premium"
            />
            <ProductGrid products={premium} />
          </section>
        </>
      )}

      <BuyDirectBand copy={copy} />
      <OurPromise copy={copy} />

      {rows
        .filter((row) => row.products.length > 0)
        .map((row, i) => (
          <section
            key={row.title}
            className="rv mx-auto max-w-[1280px] px-4 pt-14 pb-2 sm:px-10"
            aria-labelledby={`row-${i}`}
          >
            <SectionHeading id={`row-${i}`} title={row.title} href={row.href} />
            <ProductGrid products={row.products} />
          </section>
        ))}

      <CustomOrderCta
        contact={settings.contact}
        imageUrl={settings.images.customOrderCta}
        copy={copy}
      />

      {faqs.length > 0 && (
        <section
          className="rv relative overflow-hidden bg-oat px-4 py-14 sm:px-10"
          aria-labelledby="faq-title"
        >
          <Mandala size={400} speed={0.06} opacity={0.16} style={{ left: -140, bottom: -160 }} />
          <Mandala size={260} speed={-0.05} opacity={0.14} style={{ right: -90, top: -110 }} />
          <h2 id="faq-title" className="relative mb-[26px] text-center text-[30px] font-medium">
            Frequently Asked Questions
          </h2>
          <FaqList items={faqs} name="home-faq" />
        </section>
      )}

      {stories.length > 0 && (
        <>
          <GoldDivider className="pt-2" />
          <section
            className="rv mx-auto max-w-[1280px] px-4 pt-10 pb-[72px] sm:px-10"
            aria-labelledby="stories-title"
          >
            <SectionHeading
              id="stories-title"
              title="From the Workshop"
              href="/stories"
              linkLabel="View all"
              center
            />
            <div className="rv-grid grid gap-6 md:grid-cols-3">
              {stories.map((s) => (
                <StoryCard key={s.slug} story={s} />
              ))}
            </div>
          </section>
        </>
      )}

      <NewsletterPopup imageUrl={settings.images.newsletterPopup} />
    </div>
  );
}
