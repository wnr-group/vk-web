"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Sticky frosted header with a gold reading-progress line along its bottom edge. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.scrollingElement ?? document.documentElement;
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      barRef.current?.style.setProperty("transform", `scaleX(${Math.min(1, el.scrollTop / max)})`);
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

  return (
    <header className="sticky top-0 z-30 border-b border-gold/25 bg-cream/94 backdrop-blur-[14px]">
      <div className="mx-auto flex min-h-[72px] max-w-[1272px] items-center justify-between gap-6 px-4 py-2.5 sm:min-h-[88px] sm:px-6 nav:min-h-[108px] nav:gap-8">
        {children}
      </div>
      <span
        ref={barRef}
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-gold"
      />
    </header>
  );
}
