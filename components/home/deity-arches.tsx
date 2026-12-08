import Image from "next/image";
import Link from "next/link";

export type Deity = { name: string; href: string; image: string };

/** Arch-framed deity tiles, shown straight away with no scroll animation. */
export function DeityArches({ deities }: { deities: Deity[] }) {
  return (
    <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:mt-16 lg:grid-cols-6 lg:gap-[27px]">
      {deities.map((d) => (
        <li key={d.name}>
          <Link href={d.href} className="group flex flex-col items-center no-underline">
            <span className="block aspect-[181/222] w-full rounded-t-full rounded-b border border-gold/45 bg-card p-1.5 shadow-[0_18px_40px_rgba(73,53,38,.12)] transition-[transform,box-shadow] duration-[600ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-2 group-hover:shadow-[0_26px_50px_rgba(73,53,38,.22)]">
              <span className="relative block size-full overflow-hidden rounded-t-full rounded-b-[2px] bg-gold-soft">
                <Image
                  src={d.image}
                  alt={`${d.name} carving`}
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 16vw, 45vw"
                  className="scale-[1.14] object-cover"
                />
              </span>
            </span>
            <span className="mt-5 font-serif text-[26px] text-wood">{d.name}</span>
            <span aria-hidden="true" className="my-2.5 h-px w-[22px] bg-gold" />
            <span className="text-[10.5px] tracking-[.3em] text-faint transition-[color,letter-spacing] duration-[300ms,400ms] group-hover:tracking-[.36em] group-hover:text-gold-text">
              EXPLORE →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
