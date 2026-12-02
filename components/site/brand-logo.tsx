import Image from "next/image";
import Link from "next/link";
import { logos, site } from "@/lib/site";

export function BrandLogo({ src }: { src: string | null }) {
  return (
    <Link href="/" aria-label={`${site.brand} — home`} className="block shrink-0 no-underline">
      {src ? (
        <Image
          src={src}
          alt={site.brand}
          width={logos.light.width}
          height={logos.light.height}
          preload
          className="block h-14 w-auto sm:h-[72px] nav:h-[94px]"
        />
      ) : (
        <span className="font-serif text-xl text-bark sm:text-2xl">{site.brand}</span>
      )}
    </Link>
  );
}
