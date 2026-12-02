import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { Container } from "@/components/ui/primitives";
import { getSiteSettings } from "@/lib/services/settings";
import { logos, site } from "@/lib/site";

export default async function CheckoutLayout({ children }: LayoutProps<"/">) {
  const { images } = await getSiteSettings();
  return (
    <>
      <header className="border-b border-line bg-card">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-4">
          <Link href="/" aria-label={`${site.brand} — home`} className="flex">
            {images.headerLogo ? (
              <Image
                src={images.headerLogo}
                alt={site.brand}
                width={logos.light.width}
                height={logos.light.height}
                preload
                className="block h-14 w-auto sm:h-[68px]"
              />
            ) : (
              <span className="font-serif text-2xl text-bark">{site.brand}</span>
            )}
          </Link>
          <ol
            aria-label="Checkout steps"
            className="m-0 flex list-none items-center gap-2.5 p-0 text-sm font-semibold"
          >
            <li className="text-success">✓ Cart</li>
            <li aria-hidden="true" className="text-muted">
              —
            </li>
            <li aria-current="step">2 Details &amp; payment</li>
            <li aria-hidden="true" className="text-muted">
              —
            </li>
            <li className="text-muted">3 Confirmation</li>
          </ol>
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <Icon name="lock" size="s" />
            Secure checkout
          </span>
        </Container>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
