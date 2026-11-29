"use client";

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import { PhotoPlaceholder } from "@/components/ui/primitives";

export function ProductGallery({
  images,
  name,
}: {
  images: { url: string; alt: string }[];
  name: string;
}) {
  const [index, setIndex] = useState(0);
  const current = images[index];

  if (!current)
    return <PhotoPlaceholder className="h-[340px] sm:h-[500px]">Photo coming</PhotoPlaceholder>;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-[340px] overflow-hidden rounded-xl bg-linen sm:h-[500px]">
        <Image
          key={current.url}
          src={current.url}
          alt={`${name}, photo ${index + 1} of ${images.length}`}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="animate-drop object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={clsx(
                "relative h-16 cursor-pointer overflow-hidden rounded-[10px] bg-linen p-0 sm:h-[84px]",
                i === index
                  ? "border-2 border-gold"
                  : "border border-transparent hover:border-line-strong",
              )}
            >
              <Image src={img.url} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
