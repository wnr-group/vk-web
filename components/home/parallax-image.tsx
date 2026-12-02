"use client";

import Image from "next/image";
import { useScrollProgress } from "./use-scroll-progress";

/** A photo that drifts inside its frame as the section scrolls past. */
export function ParallaxImage({
  src,
  alt,
  sizes,
  className,
  position,
}: {
  src: string;
  /** CSS object-position, to keep the subject in frame. */
  position?: string;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [ref, progress] = useScrollProgress<HTMLDivElement>(0.5);
  return (
    <div ref={ref} className={className}>
      <div
        className="absolute inset-0"
        style={{ transform: `translateY(${(-6 + 12 * progress).toFixed(2)}%) scale(1.14)` }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          style={position ? { objectPosition: position } : undefined}
        />
      </div>
    </div>
  );
}
