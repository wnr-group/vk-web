"use client";

import { useEffect, useRef } from "react";

/** A product's video with the browser's own controls, shown whole on a dark frame. */
export function ProductVideo({
  src,
  poster,
  name,
  autoPlay = false,
  className,
}: {
  src: string;
  poster?: string;
  name: string;
  /** Start straight away; only use this in response to a click. */
  autoPlay?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    // If the browser refuses to start it, the controls are still there.
    if (autoPlay) ref.current?.play().catch(() => {});
  }, [autoPlay]);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      controls
      playsInline
      preload="metadata"
      aria-label={`${name}, video`}
      className={`bg-black object-contain ${className ?? ""}`}
    />
  );
}
