"use client";

import { useEffect, useState } from "react";

const R = 21;
const CIRCUMFERENCE = 2 * Math.PI * R;

export function BackToTop() {
  const [progress, setProgress] = useState(0);
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.scrollingElement ?? document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setShow(el.scrollTop > 600);
      setProgress(max > 0 ? el.scrollTop / max : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  if (!show) return null;
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        })
      }
      className="pop-in fixed right-4 bottom-24 z-40 flex size-12 cursor-pointer items-center justify-center rounded-full border-0 bg-wood p-0 text-cream shadow-[0_10px_24px_rgba(36,21,9,.3)] transition-[transform,background-color] duration-300 hover:-translate-y-[3px] hover:bg-espresso sm:right-6 print:hidden"
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="absolute inset-0 -rotate-90"
      >
        <circle cx="24" cy="24" r={R} fill="none" stroke="rgba(248,246,241,.18)" strokeWidth="2" />
        <circle
          cx="24"
          cy="24"
          r={R}
          fill="none"
          stroke="#C7A77A"
          strokeWidth="2"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          strokeLinecap="round"
        />
      </svg>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="relative">
        <path
          d="M12 19V5M5 12l7-7 7 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
