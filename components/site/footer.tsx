import Image from "next/image";
import Link from "next/link";
import { footerNav, logos, site } from "@/lib/site";
import type { Contact, Social } from "@/lib/validation/settings";
import { WhatsAppFab } from "./whatsapp-fab";

const kicker = "mb-1.5 text-[11.2px] font-medium tracking-[.38em] text-gold uppercase";
const linkClass = "text-cream/78 no-underline transition-colors duration-250 hover:text-gold-light";

export function SiteFooter({
  contact,
  logo,
}: {
  contact: Contact;
  social?: Social;
  logo: string | null;
}) {
  return (
    <footer className="bg-footer pt-16 pb-8 text-sm text-cream">
      <div className="mx-auto max-w-[1272px] px-4 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-[18px]">
            <Link href="/" aria-label={`${site.brand} — home`} className="w-fit">
              {logo ? (
                <Image
                  src={logo}
                  alt={site.brand}
                  width={logos.dark.width}
                  height={logos.dark.height}
                  className="block h-auto w-[150px]"
                />
              ) : (
                <span className="font-serif text-2xl text-cream">{site.brand}</span>
              )}
            </Link>
            <p className="max-w-[280px] leading-[1.7] text-cream/60">
              Heirloom wood carvings, shaped slowly by hand since {site.since}.
            </p>
          </div>

          {footerNav.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
              <h2 className={`${kicker} font-sans`}>{col.title}</h2>
              {col.links.map((l) => (
                <Link key={l.label} href={l.href} className={`${linkClass} w-fit`}>
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}

          <div className="flex flex-col gap-3 text-cream/80">
            <h2 className={`${kicker} font-sans`}>Contact</h2>
            <a href={contact.phoneHref} className={`${linkClass} w-fit`}>
              Phone: {contact.phoneShort}
            </a>
            <Link href="/contact" className={`${linkClass} w-fit`}>
              Contact us
            </Link>
            <span>Address: {contact.addressShort}</span>
            <Link href="/contact" className={`${linkClass} w-fit`}>
              Get a quote →
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap justify-between gap-2.5 border-t border-cream/12 pt-[22px] text-xs text-cream/50">
          <span>
            © {site.copyrightYear} {site.brand}
          </span>
          <span>Workshop photo: “Birth of the Gods” by ideowl, CC BY 2.0</span>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-1.5">
            <Link href="/privacy" className="text-cream/50 no-underline hover:text-cream">
              Privacy
            </Link>
            ·
            <Link href="/terms" className="text-cream/50 no-underline hover:text-cream">
              Terms
            </Link>
            ·
            <Link href="/shipping-policy" className="text-cream/50 no-underline hover:text-cream">
              Shipping &amp; returns
            </Link>
          </nav>
        </div>
      </div>
      <WhatsAppFab href={contact.whatsappHref} />
    </footer>
  );
}
