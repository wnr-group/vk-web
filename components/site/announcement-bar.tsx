import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import type { BannerView } from "@/lib/services/content";
import type { Contact } from "@/lib/validation/settings";

export function AnnouncementBar({ items, contact }: { items: BannerView[]; contact: Contact }) {
  const lines = items.map((t) => (
    <span key={t.id} className="flex items-center py-3 pl-10 whitespace-nowrap sm:py-[15px]">
      <span>
        {t.title && <>{t.title} </>}
        {t.highlight && <strong className="font-semibold text-gold-light">{t.highlight}</strong>}
        {t.subtitle && <> {t.subtitle}</>}
      </span>
      <span aria-hidden="true" className="ml-10 text-[8px] text-gold">
        ◆
      </span>
    </span>
  ));

  return (
    <div className="flex items-center border-b border-gold/35 bg-espresso text-[13px] text-on-dark sm:text-sm">
      <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
        {items.length > 0 && (
          <>
            <ul className="sr-only">
              {items.map((t) => (
                <li key={t.id}>
                  <Link href={t.ctaHref ?? "/"}>
                    {[t.title, t.highlight, t.subtitle].filter(Boolean).join(" ")}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="marquee-track flex w-max animate-marquee" aria-hidden="true">
              {[0, 1].map((copy) =>
                lines.map((line, i) => (
                  <Link
                    key={`${copy}-${items[i].id}`}
                    href={items[i].ctaHref ?? "/"}
                    tabIndex={-1}
                    className="no-underline transition-colors hover:text-white"
                  >
                    {line}
                  </Link>
                )),
              )}
            </div>
          </>
        )}
      </div>
      <div className="hidden shrink-0 items-center gap-[18px] border-l border-gold/25 px-6 py-3 text-[13px] md:flex">
        <a
          href={contact.phoneHref}
          className="inline-flex items-center gap-1.5 no-underline hover:text-white"
        >
          <Icon name="phone" size="s" className="text-gold" />
          {contact.phoneDisplay}
        </a>
        <a
          href={contact.whatsappHref}
          className="inline-flex items-center gap-1.5 text-gold-light no-underline hover:text-white"
        >
          <Icon name="whatsapp" size="s" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
