"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageLightbox } from "@/components/site/image-lightbox";
import { PhotoPlaceholder } from "@/components/ui/primitives";

/**
 * Thumbnails beside a 3:4 photo that zooms toward the pointer on hover. Clicking the photo opens
 * it full screen, where it can be zoomed further.
 */
export function ProductGallery({
  images,
  name,
  badge,
}: {
  /** `full`, when given, is the large copy used for the main photo and the full-screen viewer. */
  images: { url: string; full?: string; alt: string }[];
  name: string;
  badge?: string | null;
}) {
  const [index, setIndex] = useState(0);
  const [origin, setOrigin] = useState("50% 50%");
  const [viewing, setViewing] = useState<number | null>(null);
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
        role="button"
        tabIndex={0}
        aria-label={`View photo ${index + 1} full screen`}
        onClick={() => setViewing(index)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setViewing(index);
          }
        }}
        className="group relative order-1 aspect-[3/4] cursor-zoom-in overflow-hidden bg-gold-soft outline-offset-[3px] sm:order-2"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(
            `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`,
          );
        }}
      >
        <Image
          key={current.url}
          src={current.full ?? current.url}
          alt={`${name}, photo ${index + 1} of ${images.length}`}
          fill
          unoptimized
          preload
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="animate-[fade-in_.4s_ease_both] object-cover transition-transform duration-[600ms] ease-[cubic-bezier(.22,1,.36,1)] [@media(hover:hover)]:group-hover:scale-150"
          style={{ transformOrigin: origin }}
        />
        <span
          aria-hidden="true"
          className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[11.5px] font-medium text-cream backdrop-blur-sm"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-3.5 fill-none stroke-current stroke-2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
          Full screen
        </span>
        {badge && (
          <span className="absolute top-4 left-4 bg-gold-text px-2.5 py-1.5 text-[11px] font-semibold tracking-[.14em] text-white">
            {badge}
          </span>
        )}
      </div>
      <ImageLightbox
        photos={images.map((img, i) => ({
          url: img.full ?? img.url,
          alt: `${name}, photo ${i + 1} of ${images.length}`,
        }))}
        index={viewing}
        onIndex={(i) => {
          setViewing(i);
          setIndex(i);
        }}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
