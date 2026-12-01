"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 0 → 1 as the element travels from entering the bottom of the viewport to leaving the top.
 * Updates once per frame while scrolling; stays at `initial` for reduced-motion users.
 */
export function useScrollProgress<T extends HTMLElement>(initial = 0.5) {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(initial);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setProgress(Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return [ref, progress] as const;
}
