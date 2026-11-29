"use client";

import clsx from "clsx";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const CompactContext = createContext(false);

export function useHeaderCompact() {
  return useContext(CompactContext);
}

export function HeaderShell({ children }: { children: ReactNode }) {
  const [compact, setCompact] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.scrollingElement ?? document.documentElement;
      const y = el.scrollTop;
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      setCompact(y > 30);
      setProgress(Math.min(1, y / max));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <CompactContext value={compact}>
      <header
        className={clsx(
          "sticky top-0 z-30 border-b border-header-line bg-header transition-shadow duration-300",
          compact && "shadow-[0_8px_24px_rgba(43,24,16,.08)]",
        )}
      >
        <div
          className={clsx(
            "mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 transition-[padding] duration-300 sm:px-8 xl:gap-6",
            compact ? "py-1.5" : "py-3",
          )}
        >
          {children}
        </div>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-gradient-to-r from-gold to-gold-light transition-transform duration-100 ease-linear"
          style={{ transform: `scaleX(${progress})` }}
        />
      </header>
    </CompactContext>
  );
}
