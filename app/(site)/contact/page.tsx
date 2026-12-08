import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { Container, Divider, Kicker } from "@/components/ui/primitives";
import { getProductBySlug } from "@/lib/services/catalog";
import { getSiteSettings } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Contact · Get a Quote",
  description:
    "Send an enquiry or quote request — we reply within 1 working day. Call or WhatsApp the workshop in Ambattur, Chennai.",
};

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const { contact, images } = await getSiteSettings();
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.addressFull)}`;

  return (
    <Container className="flex flex-col gap-8 pt-12 pb-[88px]">
      <div className="flex max-w-[680px] flex-col gap-2">
        <Kicker>Contact · Get a Quote</Kicker>
        <h1 className="text-[40px] sm:text-[51px]">Tell us what you need</h1>
        <p className="text-[17px] text-muted">
          Send an enquiry or quote request and we will reply within 1 working day. Prefer to talk?
          Call or WhatsApp us.
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-7">
        <div className="min-w-0 flex-[999_1_560px]">
          <Suspense
            fallback={
              <div className="h-[640px] animate-pulse rounded-xl bg-line" aria-busy="true" />
            }
          >
            <ContactForm searchParams={searchParams} />
          </Suspense>
        </div>

        <aside className="flex flex-[1_1_320px] flex-col gap-4">
          <Card className="flex flex-col gap-4 p-[22px]">
            <a
              href={contact.phoneHref}
              className="flex items-center gap-3 text-espresso no-underline"
            >
              <span className="flex size-11 items-center justify-center rounded-[10px] bg-chip-gold text-chip-gold-fg">
                <Icon name="phone" />
              </span>
              <span className="flex flex-col">
                <span className="text-[13px] text-muted">Call us</span>
                <span className="text-[17px] font-semibold">{contact.phoneDisplay}</span>
              </span>
            </a>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "whatsapp", block: true })}
            >
              <Icon name="whatsapp" size="s" />
              Chat on WhatsApp
            </a>
            <Divider />
            <div className="flex gap-3 text-[13px] leading-relaxed">
              <Icon name="products" className="mt-0.5 text-gold-text" />
              <span>
                <strong>Workshop &amp; showroom</strong>
                <br />
                {contact.addressFull}
              </span>
            </div>
            <div className="flex gap-3 text-[13px] leading-relaxed">
              <Icon name="clock" className="mt-0.5 text-gold-text" />
              <span>
                <strong>Hours</strong>
                <br />
                {contact.hours}
              </span>
            </div>
          </Card>
          <Card className="overflow-hidden">
            {images.contactWorkshop && (
              <div className="relative h-[200px]">
                <Image
                  src={images.contactWorkshop}
                  alt="A craftsman in the workshop hand-carving a wooden deity"
                  fill
                  sizes="360px"
                  className="object-cover object-[50%_30%]"
                />
              </div>
            )}
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <span className="text-[13px]">
                <strong>Visit the workshop</strong>
                <br />
                <span className="text-muted">See pieces being carved</span>
              </span>
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ variant: "line", size: "sm" })}
              >
                Open in Maps
              </a>
            </div>
          </Card>
        </aside>
      </div>
    </Container>
  );
}

async function ContactForm({
  searchParams,
}: {
  searchParams: PageProps<"/contact">["searchParams"];
}) {
  const sp = await searchParams;
  const slug = typeof sp.product === "string" ? sp.product : undefined;
  const product = slug ? await getProductBySlug(slug) : null;
  const typeParam = typeof sp.type === "string" ? sp.type.toUpperCase() : "";
  const defaultType =
    typeParam === "CUSTOM" || typeParam === "OTHER" || typeParam === "QUOTE"
      ? typeParam
      : product
        ? "PRODUCT"
        : "QUOTE";

  return (
    <EnquiryForm
      variant="contact"
      defaultType={defaultType}
      product={product ? { slug: product.slug, name: product.name } : null}
      sourcePage={product ? `/contact?product=${product.slug}` : "/contact"}
    />
  );
}
