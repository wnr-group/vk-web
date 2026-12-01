"use client";

import Image from "next/image";
import { useState } from "react";
import { PhotoPlaceholder } from "@/components/ui/primitives";

/** Thumbnails beside a 3:4 photo that zooms toward the pointer on hover. */
export function ProductGallery({
  images,
  name,
  badge,
}: {
  images: { url: string; alt: string }[];
  name: string;
  badge?: string | null;
}) {
  const [index, setIndex] = useState(0);
  const [origin, setOrigin] = useState("50% 50%");
  const current = images[index];

  if (!current)
    return <PhotoPlaceholder className="aspect-[3/4] w-full">Photo coming</PhotoPlaceholder>;

  return (
    <div className="grid gap-3 sm:grid-cols-[92px_1fr] sm:gap-4">
      {images.length > 1 && (
        <div className="order-2 flex gap-3 overflow-x-auto sm:order-1 sm:flex-col sm:overflow-visible">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className="relative aspect-[3/4] w-[72px] shrink-0 cursor-pointer overflow-hidden border-0 bg-gold-soft p-0 outline-offset-[3px] transition-opacity duration-300 hover:opacity-85 sm:w-full"
              style={{
                outline:
                  i === index ? "1.5px solid var(--color-gold-text)" : "1.5px solid transparent",
              }}
            >
              <Image src={img.url} alt="" fill unoptimized sizes="92px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div
        className="group relative order-1 aspect-[3/4] cursor-zoom-in overflow-hidden bg-gold-soft sm:order-2 [@media(hover:none)]:cursor-default"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(
            `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`,
          );
        }}
      >
        <Image
          key={current.url}
          src={current.url}
          alt={`${name}, photo ${index + 1} of ${images.length}`}
          fill
          unoptimized
          preload
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="animate-[fade-in_.4s_ease_both] object-cover transition-transform duration-[600ms] ease-[cubic-bezier(.22,1,.36,1)] [@media(hover:hover)]:group-hover:scale-150"
          style={{ transformOrigin: origin }}
        />
        {badge && (
          <span className="absolute top-4 left-4 bg-gold-text px-2.5 py-1.5 text-[11px] font-semibold tracking-[.14em] text-white">
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}
