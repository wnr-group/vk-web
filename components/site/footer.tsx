import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { Icon, type IconName } from "@/components/ui/icons";
import { footerNav, site } from "@/lib/site";
import type { Contact, Social } from "@/lib/validation/settings";
import { NewsletterForm } from "./newsletter-form";
import { WhatsAppFab } from "./whatsapp-fab";

const titleClass = "font-serif text-[15px] tracking-[0.02em] text-gold-bright";
const linkClass =
  "text-sm text-on-dark no-underline transition-[color,padding] duration-200 hover:pl-1 hover:text-white";

export function SiteFooter({ contact, social: socialLinks }: { contact: Contact; social: Social }) {
  const social: { label: string; href: string; icon: IconName }[] = [
    { label: "Instagram", href: socialLinks.instagram, icon: "instagram" },
    { label: "Facebook", href: socialLinks.facebook, icon: "facebook" },
    { label: "WhatsApp", href: contact.whatsappHref, icon: "whatsapp" },
  ];

  return (
    <footer className="border-t-[3px] border-gold bg-footer text-on-dark">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 pt-14 pb-7 sm:grid-cols-2 sm:px-10 lg:grid-cols-[1fr_1.2fr_1.6fr_1fr]">
        {footerNav.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <h2 className={titleClass}>{col.title}</h2>
            <ul className="flex flex-col gap-3">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="flex flex-col gap-3">
          <h2 className={titleClass}>Join the Laxmi family</h2>
          <p className="text-sm">New pieces and workshop stories, once a month.</p>
          <NewsletterForm />
          <p className="text-sm">
            {contact.addressShort} ·{" "}
            <a href={contact.phoneHref} className={linkClass}>
              {contact.phoneShort}
            </a>
          </p>
        </div>

        <div className="flex items-start gap-3.5">
          {social
            .filter((s) => s.href)
            .map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="inline-flex size-11 items-center justify-center rounded-full text-on-dark transition-colors hover:bg-white/5 hover:text-white"
              >
                <Icon name={s.icon} />
              </a>
            ))}
        </div>
      </div>

      <div className="border-t border-footer-line">
        <Container className="flex flex-wrap justify-between gap-2 py-4 text-xs text-on-dark-subtle">
          <span>
            © {site.copyrightYear} {site.brand} · {site.tagline}
          </span>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-1.5">
            <Link href="/privacy" className="text-on-dark-subtle no-underline hover:text-white">
              Privacy
            </Link>
            ·
            <Link href="/terms" className="text-on-dark-subtle no-underline hover:text-white">
              Terms
            </Link>
            ·
            <Link
              href="/shipping-policy"
              className="text-on-dark-subtle no-underline hover:text-white"
            >
              Shipping &amp; returns
            </Link>
          </nav>
        </Container>
      </div>
      <WhatsAppFab href={contact.whatsappHref} />
    </footer>
  );
}
