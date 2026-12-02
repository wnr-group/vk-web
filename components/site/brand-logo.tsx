import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

export function BrandLogo({ src }: { src: string | null }) {
  return (
    <Link
      href="/"
      aria-label={`${site.brand} — home`}
      className="flex shrink-0 items-center no-underline nav:min-w-[260px]"
    >
      {src ? (
        <Image
          src={src}
          alt={site.brand}
          width={580}
          height={156}
          preload
          className="block h-10 w-auto sm:h-[52px]"
        />
      ) : (
        <span className="font-serif text-xl text-bark sm:text-2xl">{site.brand}</span>
      )}
    </Link>
  );
}
