"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { BannerView } from "@/lib/services/content";

const INTERVAL = 5500;

/** Rising gold dust specks: left position, size, duration and delay follow the design. */
const DUST = [7, 13, 21, 28, 34, 41, 47, 52, 58, 63, 69, 74, 80, 86, 91, 96].map((x, i) => ({
  left: `${x}%`,
  size: `${2 + ((i * 7) % 5)}px`,
  duration: `${8 + ((i * 5) % 7)}s`,
  delay: `${((i * 1.3) % 9).toFixed(1)}s`,
}));

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function HeroSlider({ slides }: { slides: BannerView[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || paused || reduceMotion) return;
    const timer = setInterval(() => setCurrent((c) => (c + 1) % count), INTERVAL);
    return () => clearInterval(timer);
  }, [count, paused, reduceMotion]);

  // Scroll parallax: text drifts down and fades, video zooms, pillars and beam part.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduceMotion) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y > 1400) return;
      el.style.setProperty("--hero-ty", `${(y * 0.32).toFixed(1)}px`);
      el.style.setProperty("--hero-op", Math.max(0, 1 - y / 620).toFixed(3));
      el.style.setProperty("--hero-vs", (1 + Math.min(y, 800) * 0.00028).toFixed(4));
      el.style.setProperty("--hero-px", `${Math.min(y * 0.12, 90).toFixed(1)}px`);
      el.style.setProperty("--hero-by", `${(-Math.min(y * 0.08, 60)).toFixed(1)}px`);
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
  }, [reduceMotion]);

  if (count === 0) return null;
  const go = (i: number) => setCurrent(((i % count) + count) % count);
  // One background video plays behind every slide's text, as in the design.
  const videoSlide = reduceMotion ? undefined : slides.find((s) => s.videoUrl);

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative h-[58vw] overflow-hidden bg-[#2C1B10] sm:h-[640px] lg:h-[780px]"
    >
      {videoSlide?.videoUrl && (
        <video
          src={videoSlide.videoUrl}
          poster={videoSlide.imageUrl ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 block size-full origin-center object-cover"
          style={{ transform: "scale(var(--hero-vs, 1))" }}
        />
      )}

      {slides.map((s, i) => {
        const on = i === current;
        const Title = i === 0 ? "h1" : "h2";
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={!on}
            className={clsx(
              "absolute inset-0 transition-opacity duration-[1100ms] ease-[ease]",
              on ? "hero-on opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {!videoSlide && s.imageUrl && (
              <Image
                src={s.imageUrl}
                alt=""
                fill
                preload={i === 0}
                sizes="100vw"
                className={clsx("object-cover", on && "animate-hero-zoom")}
              />
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,16,10,.15)_0%,rgba(30,16,10,.45)_55%,rgba(30,16,10,.85)_100%)]" />
            <div
              className="hero-txt absolute inset-0 flex flex-col items-center justify-center gap-2 px-16 pt-6 text-center sm:gap-[18px] sm:px-[118px] sm:pt-[60px] lg:px-[300px] xl:px-[320px]"
              style={{
                transform: "translateY(var(--hero-ty, 0px))",
                opacity: "var(--hero-op, 1)",
              }}
            >
              <Title className="font-serif text-lg leading-[1.08] font-normal tracking-[.03em] text-[#FBF3E4] uppercase [text-shadow:0_2px_24px_rgba(0,0,0,.45)] sm:text-[40px] lg:text-[46px] xl:text-[60px]">
                {s.title.split(" ").map((word, k) => (
                  <span
                    key={k}
                    className="hero-word"
                    style={{ animationDelay: `${(0.15 + k * 0.09).toFixed(2)}s` }}
                  >
                    {word}
                    {" "}
                  </span>
                ))}
              </Title>
              {s.subtitle ? (
                <p className="line-clamp-2 max-w-[640px] text-[9px] leading-[1.6] tracking-[.24em] text-on-dark-strong uppercase sm:line-clamp-none sm:text-sm sm:leading-[1.9] sm:tracking-[.32em]">
                  {s.subtitle}
                </p>
              ) : (
                <span />
              )}
              {s.ctaLabel && s.ctaHref && (
                <Link
                  href={s.ctaHref}
                  tabIndex={on ? 0 : -1}
                  className="mt-1 inline-flex min-h-10 items-center rounded-full border-[1.5px] border-[rgba(250,244,234,.65)] bg-[rgba(43,27,16,.45)] px-4 text-xs font-medium text-cream no-underline backdrop-blur-[4px] transition-colors duration-300 hover:bg-cream hover:text-espresso sm:mt-2.5 sm:min-h-[52px] sm:px-[30px] sm:text-[15px]"
                >
                  {s.ctaLabel}
                </Link>
              )}
            </div>
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
      >
        {DUST.map((d) => (
          <span
            key={d.left}
            className="hero-dust"
            style={{
              left: d.left,
              width: d.size,
              height: d.size,
              animationDuration: d.duration,
              animationDelay: d.delay,
            }}
          />
        ))}
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3]">
        <div
          className="absolute inset-x-0 top-0 h-[11.4%]"
          style={{ transform: "translateY(var(--hero-by, 0px))" }}
        >
          <div className="hero-beam size-full" />
        </div>
        <Pillar side="l" style={{ transform: "translateX(calc(var(--hero-px, 0px) * -1))" }} />
        <Pillar side="r" style={{ transform: "translateX(var(--hero-px, 0px))" }} />
      </div>

      {count > 1 && (
        <>
          <div className="absolute bottom-2.5 left-1/2 z-[4] flex -translate-x-1/2 gap-2 sm:bottom-[22px]">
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
          <div className="absolute right-4 bottom-[18px] z-[4] flex gap-2.5 max-sm:hidden sm:right-[118px] lg:right-[320px]">
            {[
              { label: "Previous slide", d: "M15 6l-6 6 6 6", step: -1 },
              { label: "Next slide", d: "M9 6l6 6-6 6", step: 1 },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                aria-label={b.label}
                onClick={() => go(current + b.step)}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-card text-espresso shadow-[0_4px_14px_rgba(43,24,16,.18)] transition-[transform,background-color] duration-200 hover:scale-[1.08] hover:bg-white"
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

function Pillar({ side, style }: { side: "l" | "r"; style: CSSProperties }) {
  return (
    <div
      className={clsx(
        "absolute inset-y-0 w-auto sm:w-[98px] lg:w-auto",
        side === "l" ? "left-0" : "right-0",
      )}
      style={style}
    >
      <div className={clsx("hero-pw w-auto sm:w-full lg:w-auto", side)}>
        <Image
          src={side === "l" ? "/home/pillar-left.webp" : "/home/pillar-right.webp"}
          alt=""
          width={640}
          height={side === "l" ? 1741 : 1737}
          unoptimized
          loading="eager"
          className={clsx(
            "block h-full w-auto object-cover sm:w-full lg:w-auto",
            side === "l" ? "hero-pillar-l object-left" : "hero-pillar-r object-right",
          )}
        />
      </div>
    </div>
  );
}
