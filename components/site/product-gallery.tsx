"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import { ImageLightbox } from "@/components/site/image-lightbox";
import { ProductVideo } from "@/components/site/product-video";
import { PhotoPlaceholder } from "@/components/ui/primitives";

/**
 * Thumbnails beside a 3:4 photo that zooms toward the pointer on hover. Clicking the photo opens
 * it full screen, where it can be zoomed further. A product video, if there is one, is the second
 * thumbnail and plays in the same frame.
 */
export function ProductGallery({
  images,
  videoUrl,
  name,
  badge,
}: {
  /** `full`, when given, is the large copy used for the main photo and the full-screen viewer. */
  images: { url: string; full?: string; alt: string }[];
  videoUrl?: string | null;
  name: string;
  badge?: string | null;
}) {
  const [index, setIndex] = useState(0);
  const [origin, setOrigin] = useState("50% 50%");
  const [viewing, setViewing] = useState<number | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const current = images[index];

  if (!current && videoUrl)
    return <ProductVideo src={videoUrl} name={name} className="aspect-[3/4] w-full" />;
  if (!current)
    return <PhotoPlaceholder className="aspect-[3/4] w-full">Photo coming</PhotoPlaceholder>;

  return (
    <div className="grid gap-3 sm:grid-cols-[92px_1fr] sm:gap-4">
      {(images.length > 1 || videoUrl) && (
        <div className="order-2 flex gap-3 overflow-x-auto sm:order-1 sm:flex-col sm:overflow-visible">
          {images.map((img, i) => (
            <Fragment key={img.url}>
              <button
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-pressed={!showVideo && i === index}
                onClick={() => {
                  setIndex(i);
                  setShowVideo(false);
                }}
                className="relative aspect-[3/4] w-[72px] shrink-0 cursor-pointer overflow-hidden border-0 bg-gold-soft p-0 outline-offset-[3px] transition-opacity duration-300 hover:opacity-85 sm:w-full"
                style={{
                  outline:
                    !showVideo && i === index
                      ? "1.5px solid var(--color-gold-text)"
                      : "1.5px solid transparent",
                }}
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  unoptimized
                  sizes="92px"
                  className="object-cover"
                />
              </button>
              {i === 0 && videoUrl && (
                <button
                  type="button"
                  aria-label="Show video"
                  aria-pressed={showVideo}
                  onClick={() => setShowVideo(true)}
                  className="relative aspect-[3/4] w-[72px] shrink-0 cursor-pointer overflow-hidden border-0 bg-gold-soft p-0 outline-offset-[3px] transition-opacity duration-300 hover:opacity-85 sm:w-full"
                  style={{
                    outline: showVideo
                      ? "1.5px solid var(--color-gold-text)"
                      : "1.5px solid transparent",
                  }}
                >
                  <Image
                    src={img.url}
                    alt=""
                    fill
                    unoptimized
                    sizes="92px"
                    className="object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-[11px] font-medium text-cream"
                  >
                    <svg viewBox="0 0 24 24" className="size-6 fill-current">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Video
                  </span>
                </button>
              )}
            </Fragment>
          ))}
        </div>
      )}
      {showVideo && videoUrl ? (
        <ProductVideo
          src={videoUrl}
          poster={current.full ?? current.url}
          name={name}
          autoPlay
          className="order-1 aspect-[3/4] w-full sm:order-2"
        />
      ) : (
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
      )}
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
