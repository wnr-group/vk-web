"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, type RefObject } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { mainNav, site } from "@/lib/site";
import type { Contact } from "@/lib/validation/settings";

const extraLinks = [
  { label: "About us", href: "/about" },
  { label: "Contact us", href: "/contact" },
  { label: "Wholesale login", href: "/wholesale/login" },
];

function CloseOnNavigate({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const pathname = usePathname();
  useEffect(() => dialogRef.current?.close(), [pathname, dialogRef]);
  return null;
}

export function MobileMenu({ contact }: { contact: Contact }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Suspense fallback={null}>
        <CloseOnNavigate dialogRef={dialogRef} />
      </Suspense>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-bark transition-colors hover:bg-sand-2 nav:hidden"
      >
        <Icon name="menu" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        className="m-0 ml-auto h-dvh max-h-dvh w-[min(360px,88vw)] max-w-none border-0 bg-header p-0 text-espresso backdrop:bg-espresso/50"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-header-line px-5 py-3">
            <span className="font-serif text-lg font-semibold text-wood">{site.brand}</span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-bark hover:bg-sand-2"
            >
              <Icon name="close" />
            </button>
          </div>

          <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-3">
            <Suspense fallback={<MainLinks pathname="" />}>
              <MainLinksWithPath />
            </Suspense>
            <ul className="mt-3 flex flex-col border-t border-header-line pt-3">
              {extraLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="flex min-h-11 items-center rounded-lg px-3 text-[15px] text-muted no-underline hover:bg-sand hover:text-espresso"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-3 border-t border-header-line p-5">
            <ButtonLink href="/contact" variant="gold" block>
              Get a Quote
            </ButtonLink>
            <div className="flex gap-3">
              <a
                href={contact.phoneHref}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-line-strong bg-white text-sm font-semibold no-underline"
              >
                <Icon name="phone" size="s" className="text-gold-text" />
                Call
              </a>
              <a
                href={contact.whatsappHref}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-whatsapp text-sm font-semibold text-white no-underline"
              >
                <Icon name="whatsapp" size="s" />
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

function MainLinksWithPath() {
  return <MainLinks pathname={usePathname()} />;
}

function MainLinks({ pathname }: { pathname: string }) {
  return (
    <ul className="flex flex-col">
      {mainNav.map((item) =>
        "children" in item ? (
          <li key={item.label}>
            <details className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-lg px-3 text-base font-medium text-bark hover:bg-sand [&::-webkit-details-marker]:hidden">
                {item.label}
                <Icon
                  name="chevronDown"
                  size="s"
                  className="transition-transform group-open:rotate-180"
                />
              </summary>
              <ul className="mb-1 ml-3 border-l border-line pl-2">
                {item.children.map((c) => (
                  <li key={c.label}>
                    <Link
                      href={c.href}
                      className="flex min-h-11 items-center rounded-lg px-3 text-[15px] text-bark no-underline hover:bg-sand hover:text-gold-text"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ) : (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className="flex min-h-12 items-center rounded-lg px-3 text-base font-medium text-bark no-underline hover:bg-sand aria-[current=page]:text-gold-text"
            >
              {item.label}
            </Link>
          </li>
        ),
      )}
    </ul>
  );
}
