import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

export function BrandLogo() {
  return (
    <Link
      href="/"
      aria-label={`${site.brand} — home`}
      className="flex shrink-0 items-center no-underline nav:min-w-[260px]"
    >
      <Image
        src="/brand/logo-header.webp"
        alt={site.brand}
        width={580}
        height={156}
        preload
        className="block h-10 w-auto sm:h-[52px]"
      />
    </Link>
  );
}
