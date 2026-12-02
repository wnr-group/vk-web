import type { BannerPlacement, FaqPage } from "@prisma/client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  BannerForm,
  FaqForm,
  HomeRowsForm,
  SiteImageSlot,
  StatsForm,
  type BannerValues,
} from "@/components/admin/content-forms";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { requireAdminPage } from "@/lib/auth/staff";
import { mediaUrl } from "@/lib/media";
import { listAdminCategories } from "@/lib/services/admin-catalog";
import { listAdminBanners, listAdminFaqs, readSetting } from "@/lib/services/admin-content";
import {
  defaultSettings,
  parseSettings,
  SITE_IMAGE_SLOTS,
  SITE_VIDEO_SLOTS,
  type SiteImageSlot as Slot,
} from "@/lib/validation/settings";
import { deleteBannerAction, deleteFaqAction, moveBannerAction, moveFaqAction } from "./actions";

export const instant = false;

export const metadata: Metadata = { title: "Home & content" };

const SECTIONS = {
  hero: "Hero slides",
  tiles: "Home tiles",
  ticker: "Ticker",
  faqs: "FAQs",
  home: "Stats & rows",
  photos: "Site photos",
} as const;
type Section = keyof typeof SECTIONS;

const PLACEMENT: Partial<Record<Section, BannerPlacement>> = {
  hero: "HOME_HERO",
  tiles: "HOME_TILE",
  ticker: "TICKER",
};

function dateInput(d: Date | null) {
  return d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d) : "";
}

export default async function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  await requireAdminPage();
  const sp = await searchParams;
  const section: Section =
    (Object.keys(SECTIONS) as Section[]).find((s) => s === sp.section) ?? "hero";

  return (
    <>
      <PageHeader
        title="Home & content"
        subtitle="Everything customers see on the home page and around the site. Changes appear on the website as soon as you save."
      >
        <nav aria-label="Content sections" className="flex overflow-x-auto">
          {(Object.keys(SECTIONS) as Section[]).map((s) => (
            <Link
              key={s}
              href={s === "hero" ? "/admin/content" : `/admin/content?section=${s}`}
              aria-current={s === section ? "page" : undefined}
              className={`mr-5 shrink-0 border-b-2 px-1 py-3 text-sm font-semibold no-underline ${s === section ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso"}`}
            >
              {SECTIONS[s]}
            </Link>
          ))}
        </nav>
      </PageHeader>
      <PageBody>
        {PLACEMENT[section] && <Banners placement={PLACEMENT[section]!} />}
        {section === "faqs" && <Faqs />}
        {section === "home" && <HomeSettings />}
        {section === "photos" && <Photos />}
      </PageBody>
    </>
  );
}

const BANNER_HELP: Record<BannerPlacement, string> = {
  HOME_HERO:
    "Large photos at the top of the home page. They crossfade every 5.5 seconds in this order.",
  HOME_TILE:
    "Round photo tiles under the hero (e.g. Ganesha, Pooja Mandirs). Each can link anywhere.",
  TICKER:
    "Lines that scroll in the dark strip above the header on every page. Use dates for offers.",
};

async function Banners({ placement }: { placement: BannerPlacement }) {
  const banners = await listAdminBanners(placement);
  const now = new Date();
  return (
    <>
      <p className="text-sm text-muted">{BANNER_HELP[placement]}</p>
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-lg">Add new</h2>
        <BannerForm placement={placement} banner={null} />
      </Card>
      <ol className="flex flex-col gap-4">
        {banners.map((b, i) => {
          const live =
            b.isActive && (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt > now);
          const values: BannerValues = {
            id: b.id,
            title: b.title,
            subtitle: b.subtitle,
            highlight: b.highlight,
            imageKey: b.imageKey,
            videoKey: b.videoKey,
            videoUrl: mediaUrl(b.videoKey),
            imageUrl: b.imageUrl,
            ctaLabel: b.ctaLabel,
            ctaHref: b.ctaHref,
            isActive: b.isActive,
            startsAt: dateInput(b.startsAt),
            endsAt: dateInput(b.endsAt),
          };
          return (
            <li key={b.id}>
              <Card className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {b.imageUrl && (
                      <span
                        className={`relative block size-14 shrink-0 overflow-hidden bg-linen ${placement === "HOME_TILE" ? "rounded-full" : "rounded-lg"}`}
                      >
                        <Image src={b.imageUrl} alt="" fill sizes="56px" className="object-cover" />
                      </span>
                    )}
                    <span className="min-w-0 truncate font-semibold">
                      {[b.title, b.highlight, b.subtitle].filter(Boolean).join(" ")}
                    </span>
                    <Chip tone={live ? "ok" : "mute"}>
                      {live ? "Live" : b.isActive ? "Scheduled / ended" : "Off"}
                    </Chip>
                  </div>
                  <div className="flex gap-1">
                    <form action={moveBannerAction.bind(null, b.id, -1)}>
                      <button
                        type="submit"
                        disabled={i === 0}
                        aria-label="Move up"
                        className="min-h-9 cursor-pointer rounded-lg border border-line bg-white px-3 disabled:opacity-40"
                      >
                        ↑
                      </button>
                    </form>
                    <form action={moveBannerAction.bind(null, b.id, 1)}>
                      <button
                        type="submit"
                        disabled={i === banners.length - 1}
                        aria-label="Move down"
                        className="min-h-9 cursor-pointer rounded-lg border border-line bg-white px-3 disabled:opacity-40"
                      >
                        ↓
                      </button>
                    </form>
                    <form action={deleteBannerAction.bind(null, b.id)}>
                      <ConfirmSubmit
                        message="Delete this banner? It disappears from the website straight away."
                        className="min-h-9 cursor-pointer rounded-lg px-3 text-sm font-semibold text-danger"
                      >
                        Delete
                      </ConfirmSubmit>
                    </form>
                  </div>
                </div>
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-gold-text">
                    Edit
                  </summary>
                  <div className="pt-3">
                    <BannerForm placement={placement} banner={values} />
                  </div>
                </details>
              </Card>
            </li>
          );
        })}
      </ol>
    </>
  );
}

async function Faqs() {
  const pages: { page: FaqPage; label: string }[] = [
    { page: "HOME", label: "Home page" },
    { page: "CUSTOM_MADE", label: "Custom-Made page" },
  ];
  const lists = await Promise.all(pages.map((p) => listAdminFaqs(p.page)));
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      {pages.map((p, idx) => (
        <section key={p.page} className="flex flex-col gap-4" aria-labelledby={`faq-${p.page}`}>
          <h2 id={`faq-${p.page}`} className="text-xl">
            {p.label}
          </h2>
          <Card className="flex flex-col gap-3 p-5">
            <h3 className="font-sans text-sm font-semibold">Add a question</h3>
            <FaqForm page={p.page} faq={null} />
          </Card>
          <ol className="flex flex-col gap-3">
            {lists[idx].map((f, i) => (
              <li key={f.id}>
                <Card className="flex flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-serif font-semibold">{f.question}</span>
                    <div className="flex shrink-0 gap-1">
                      <form action={moveFaqAction.bind(null, f.id, -1)}>
                        <button
                          type="submit"
                          disabled={i === 0}
                          aria-label="Move up"
                          className="min-h-8 cursor-pointer rounded border border-line bg-white px-2 disabled:opacity-40"
                        >
                          ↑
                        </button>
                      </form>
                      <form action={moveFaqAction.bind(null, f.id, 1)}>
                        <button
                          type="submit"
                          disabled={i === lists[idx].length - 1}
                          aria-label="Move down"
                          className="min-h-8 cursor-pointer rounded border border-line bg-white px-2 disabled:opacity-40"
                        >
                          ↓
                        </button>
                      </form>
                      <form action={deleteFaqAction.bind(null, f.id)}>
                        <ConfirmSubmit
                          message={`Delete the question “${f.question}”?`}
                          className="min-h-8 cursor-pointer rounded px-2 text-sm font-semibold text-danger"
                        >
                          Delete<span className="sr-only"> {f.question}</span>
                        </ConfirmSubmit>
                      </form>
                    </div>
                  </div>
                  {!f.isActive && (
                    <Chip tone="mute" className="self-start">
                      Hidden
                    </Chip>
                  )}
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-gold-text">
                      Edit
                    </summary>
                    <div className="pt-3">
                      <FaqForm
                        page={p.page}
                        faq={{
                          id: f.id,
                          question: f.question,
                          answer: f.answer,
                          isActive: f.isActive,
                        }}
                      />
                    </div>
                  </details>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

async function HomeSettings() {
  const [stats, rows, categories] = await Promise.all([
    readSetting<unknown>("stats"),
    readSetting<unknown>("home.rows"),
    listAdminCategories(),
  ]);
  const parsed = parseSettings({ stats, "home.rows": rows });
  return (
    <>
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-lg">Stats</h2>
        <p className="text-sm text-muted">
          Shown in the “Years of Mastery” band, Why Choose Us and on the About page.
        </p>
        <StatsForm stats={stats ? parsed.stats : defaultSettings.stats} />
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-lg">Product rows</h2>
        <HomeRowsForm rows={parsed.homeRows} categorySlugs={categories.map((c) => c.slug)} />
      </Card>
    </>
  );
}

async function Photos() {
  const current = (await readSetting<Record<string, string>>("site.images")) ?? {};
  return (
    <>
      <p className="text-sm text-muted">
        Photos, logos and reel videos used around the site. Product photos are managed on each
        product; hero slides and tiles on their own tabs.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {(Object.keys(SITE_IMAGE_SLOTS) as Slot[]).map((slot) => {
          const key = current[slot];
          return (
            <SiteImageSlot
              key={slot}
              slot={slot}
              label={SITE_IMAGE_SLOTS[slot]}
              video={SITE_VIDEO_SLOTS.includes(slot)}
              initial={key ? { key, url: mediaUrl(key)! } : null}
            />
          );
        })}
      </div>
    </>
  );
}
