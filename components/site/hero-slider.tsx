"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { BannerView } from "@/lib/services/content";

const INTERVAL = 5500;

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function HeroSlider({ slides }: { slides: BannerView[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(() => setCurrent((c) => (c + 1) % count), INTERVAL);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;
  const go = (i: number) => setCurrent(((i % count) + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative h-[460px] overflow-hidden rounded-b-[18px] bg-espresso sm:h-[600px]"
    >
      {slides.map((s, i) => {
        const on = i === current;
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={!on}
            className={clsx(
              "absolute inset-0 transition-opacity duration-[1100ms] ease-in-out",
              on ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {s.videoUrl && !reduceMotion ? (
              <video
                src={s.videoUrl}
                poster={s.imageUrl ?? undefined}
                autoPlay
                muted
                loop
                playsInline
                preload={i === 0 ? "auto" : "none"}
                aria-hidden="true"
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              s.imageUrl && (
                <Image
                  src={s.imageUrl}
                  alt=""
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className={clsx("object-cover", on && "animate-hero-zoom")}
                />
              )
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,16,10,.15)_0%,rgba(30,16,10,.45)_55%,rgba(30,16,10,.85)_100%)]" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 px-6 text-center sm:px-10">
              {i === 0 ? (
                <h1
                  className={clsx(
                    "text-[34px] leading-tight text-card [text-shadow:0_2px_20px_rgba(0,0,0,.35)] sm:text-[52px]",
                    on && "animate-fade-up",
                  )}
                >
                  {s.title}
                </h1>
              ) : (
                <h2
                  className={clsx(
                    "text-[34px] leading-tight text-card [text-shadow:0_2px_20px_rgba(0,0,0,.35)] sm:text-[52px]",
                    on && "animate-fade-up",
                  )}
                >
                  {s.title}
                </h2>
              )}
              {s.subtitle && (
                <p
                  className={clsx(
                    "max-w-[640px] text-base text-cream sm:text-xl",
                    on && "animate-fade-up [animation-delay:.15s]",
                  )}
                >
                  {s.subtitle}
                </p>
              )}
              {s.ctaLabel && s.ctaHref && (
                <Link
                  href={s.ctaHref}
                  tabIndex={on ? 0 : -1}
                  className={clsx(
                    "mt-2 inline-flex min-h-[46px] items-center rounded border-[1.5px] border-cream px-6 text-[15px] font-medium text-cream no-underline transition-colors duration-300 hover:bg-cream hover:text-espresso",
                    on && "animate-fade-up [animation-delay:.3s]",
                  )}
                >
                  {s.ctaLabel}
                </Link>
              )}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <>
          <div className="absolute bottom-[22px] left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === current}
                onClick={() => go(i)}
                className={clsx(
                  "h-2 cursor-pointer rounded-full border-0 p-0 transition-[width,background-color] duration-400",
                  i === current ? "w-7 bg-card" : "w-2 bg-card/50",
                )}
              />
            ))}
          </div>
          <div className="absolute right-4 bottom-[18px] flex gap-2.5 max-sm:hidden sm:right-9">
            {[
              { label: "Previous slide", d: "M15 6l-6 6 6 6", step: -1 },
              { label: "Next slide", d: "M9 6l6 6-6 6", step: 1 },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                aria-label={b.label}
                onClick={() => go(current + b.step)}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-card text-espresso shadow-[0_4px_14px_rgba(43,24,16,.18)] transition-transform duration-200 hover:scale-[1.08]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={b.d} />
                </svg>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
