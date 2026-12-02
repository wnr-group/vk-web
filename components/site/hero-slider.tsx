"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { BannerView } from "@/lib/services/content";

const INTERVAL = 5500;
const HERO_HEIGHT = 792;

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Home hero from the v4 design: workshop video inside VK's carved temple frame. Pillars slide in
 * and the beam drops in on load; on scroll the video sinks and zooms, the pillars part and the
 * headline drifts down.
 */
/** The carved frame and footage, from the site image slots (Admin → Content). */
export type HeroFrame = {
  pillarLeft: string | null;
  pillarRight: string | null;
  beam: string | null;
  crest: string | null;
  video: string | null;
  poster: string | null;
};

export function HeroSlider({ slides, frame }: { slides: BannerView[]; frame: HeroFrame }) {
  const [current, setCurrent] = useState(0);
  const [changed, setChanged] = useState(false);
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
    const timer = setInterval(() => {
      setChanged(true);
      setCurrent((c) => (c + 1) % count);
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [count, paused, reduceMotion]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduceMotion) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y > HERO_HEIGHT * 1.6) return;
      const hp = Math.pow(Math.min(1, y / HERO_HEIGHT), 1.4);
      el.style.setProperty("--hero-vy", `${(14 * hp).toFixed(2)}%`);
      el.style.setProperty("--hero-vs", (1 + 0.18 * hp).toFixed(4));
      el.style.setProperty("--hero-px", `${(22 * hp).toFixed(2)}%`);
      el.style.setProperty("--hero-ty", `${(140 * hp).toFixed(1)}px`);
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
  const go = (i: number) => {
    setChanged(true);
    setCurrent(((i % count) + count) % count);
  };
  // The first headline waits for the frame to settle; later slides start straight away.
  const start = changed ? 0.15 : 1.1;

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative isolate h-[58vw] min-h-[300px] overflow-hidden bg-espresso sm:h-[640px] lg:h-[792px]"
    >
      <div className="absolute inset-x-0 top-[7.3%] bottom-0 -z-20 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{ transform: "translateY(var(--hero-vy, 0%)) scale(var(--hero-vs, 1))" }}
        >
          {frame.video && !reduceMotion ? (
            <video
              src={frame.video}
              poster={frame.poster ?? undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
              className="block size-full animate-[fade-in_1.6s_ease_.15s_both] object-cover"
            />
          ) : (
            frame.poster && (
              <Image
                src={frame.poster}
                alt=""
                fill
                unoptimized
                preload
                sizes="100vw"
                className="object-cover"
              />
            )
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_45%_50%_at_50%_55%,rgba(23,15,8,.5),transparent_75%)] max-sm:bg-[radial-gradient(ellipse_70%_60%_at_50%_55%,rgba(23,15,8,.55),transparent_80%)]"
      />

      <div aria-hidden="true" className="hero-depth pointer-events-none absolute inset-0" />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]">
        {frame.beam && (
          <div
            className="hero-beam absolute inset-x-0 top-0 h-[7.3%]"
            style={{ "--hero-beam": `url("${frame.beam}")` } as CSSProperties}
          />
        )}
        {frame.pillarLeft && (
          <Pillar
            side="l"
            src={frame.pillarLeft}
            style={{ transform: "translateX(calc(var(--hero-px, 0%) * -1)) scaleX(.74)" }}
          />
        )}
        {frame.pillarRight && (
          <Pillar
            side="r"
            src={frame.pillarRight}
            style={{ transform: "translateX(var(--hero-px, 0%)) scaleX(.74)" }}
          />
        )}
        {frame.crest && (
          <div className="hero-crest">
            <Image
              src={frame.crest}
              alt=""
              width={900}
              height={424}
              unoptimized
              preload
              className="block h-auto w-full"
            />
          </div>
        )}
      </div>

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
              "absolute inset-0 z-[2] transition-opacity duration-700",
              on ? "hero-on opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <div
              className="flex h-full flex-col items-center justify-center px-[18%] pt-[12%] text-center sm:px-[120px] sm:pt-[110px] lg:px-[260px]"
              style={{ transform: "translateY(var(--hero-ty, 0px))" }}
            >
              <Title className="m-0 font-serif text-[22px] leading-[1.15] tracking-[.02em] text-cream uppercase [text-shadow:0_2px_6px_rgba(20,10,4,.55),0_0_40px_rgba(20,10,4,.55)] sm:text-5xl sm:leading-[1.2] lg:text-[64px] lg:leading-[80px]">
                {s.title.split(" ").map((word, k) => (
                  <span key={k}>
                    <span
                      className="hero-word"
                      style={{ animationDelay: `${(start + k * 0.13).toFixed(2)}s` }}
                    >
                      {word}
                    </span>{" "}
                  </span>
                ))}
              </Title>
              <div
                aria-hidden="true"
                className="hero-orn hero-in mt-2 sm:mt-3.5"
                style={{ animationDelay: `${(start + 0.55).toFixed(2)}s` }}
              >
                <i />
                <b />
                <i />
              </div>
              {s.subtitle && (
                <p
                  className="hero-in mt-2 line-clamp-2 text-[9px] tracking-[.28em] text-cream uppercase [text-shadow:0_1px_10px_rgba(20,10,4,.6)] sm:mt-3.5 sm:text-base sm:tracking-[.34em] lg:text-[18.4px]"
                  style={{ animationDelay: `${(start + 0.65).toFixed(2)}s` }}
                >
                  {s.subtitle}
                </p>
              )}
              {s.ctaLabel && s.ctaHref && (
                <Link
                  href={s.ctaHref}
                  tabIndex={on ? 0 : -1}
                  className="hero-in mt-3 inline-flex h-9 items-center justify-center rounded-full border border-cream/60 bg-[rgba(58,38,24,.62)] px-5 text-xs font-medium text-cream no-underline backdrop-blur-[6px] transition-[background-color,color,transform] duration-300 hover:-translate-y-px hover:bg-cream hover:text-espresso sm:mt-[27px] sm:h-12 sm:px-9 sm:text-sm"
                  style={{ animationDelay: `${(start + 0.85).toFixed(2)}s` }}
                >
                  {s.ctaLabel}
                </Link>
              )}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <div className="absolute bottom-2.5 left-1/2 z-[3] flex -translate-x-1/2 gap-2 sm:bottom-6">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === current}
              onClick={() => go(i)}
              className={clsx(
                "h-1.5 cursor-pointer rounded-full border-0 p-0 transition-[width,background-color] duration-400",
                i === current ? "w-7 bg-cream" : "w-1.5 bg-cream/50",
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function Pillar({ side, src, style }: { side: "l" | "r"; src: string; style: CSSProperties }) {
  return (
    <div
      className={clsx(
        "absolute inset-y-0",
        side === "l" ? "hero-pillar-l left-0" : "hero-pillar-r right-0",
      )}
    >
      <Image
        src={src}
        alt=""
        width={side === "l" ? 430 : 423}
        height={1100}
        unoptimized
        loading="eager"
        className={clsx(
          "block h-full w-auto max-w-none",
          side === "l"
            ? "origin-left drop-shadow-[8px_0_18px_rgba(0,0,0,.5)]"
            : "origin-right drop-shadow-[-8px_0_18px_rgba(0,0,0,.5)]",
        )}
        style={style}
      />
    </div>
  );
}
