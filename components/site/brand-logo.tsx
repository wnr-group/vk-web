"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { useHeaderCompact } from "./header-shell";

export function BrandLogo({ logoUrl }: { logoUrl: string | null }) {
  const compact = useHeaderCompact();
  return (
    <Link
      href="/"
      aria-label={`${site.brand} — home`}
      className="flex shrink-0 items-center gap-3 text-espresso no-underline nav:mr-2 2xl:mr-11"
    >
      {logoUrl && (
        <Image
          src={logoUrl}
          alt=""
          width={72}
          height={72}
          priority
          className={clsx(
            "block mix-blend-multiply transition-[width,height] duration-300",
            compact ? "size-12 sm:size-14" : "size-14 sm:size-[72px]",
          )}
        />
      )}
      <span className="hidden flex-col border-l border-divider pl-3 leading-[1.15] sm:flex">
        <span className="font-serif text-lg font-semibold text-wood sm:text-[21px]">
          {site.brand}
        </span>
        <span className="mt-1 text-[10px] font-semibold tracking-[0.12em] text-gold-text uppercase nav:tracking-[0.07em] 2xl:tracking-[0.12em]">
          {site.tagline}
        </span>
      </span>
    </Link>
  );
}
