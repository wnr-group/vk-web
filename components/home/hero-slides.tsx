"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export type HeroSlide = {
  kicker: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  price: string | null;
  image: string | null;
  alt: string;
  position: string;
};

const arrow =
  "flex size-[50px] cursor-pointer items-center justify-center rounded-full border-0 bg-[#fffdf9] text-espresso shadow-[0_10px_24px_rgba(36,21,9,.25)] transition-[transform,background-color,color] duration-300 hover:-translate-y-0.5 hover:bg-wood hover:text-cream max-sm:size-11";

/**
 * The hero's slides with dots, arrows and a progress bar. The bar's CSS animation is the timer, so
 * hovering or focusing a control pauses both, and reduced motion turns the rotation off.
 */
export function HeroSlides({ slides }: { slides: HeroSlide[] }) {
  // `turn` restarts the bar on every change, including choosing the slide already showing.
  const [{ index, turn }, setState] = useState({ index: 0, turn: 0 });
  const go = (n: number) =>
    setState((s) => ({ index: (n + slides.length) % slides.length, turn: s.turn + 1 }));

  return (
    <>
      <div className="relative z-[3] grid h-full max-lg:px-5 max-lg:pt-12 max-lg:pb-[104px] sm:max-lg:px-12 lg:px-[220px] xl:px-[calc(300px-var(--po))]">
        {slides.map((s, i) => {
          const on = i === index;
          return (
            <div
              key={s.title}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              inert={!on}
              className="col-start-1 row-start-1 grid items-center gap-9 transition-[opacity,transform,filter] duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] max-sm:content-start max-sm:justify-items-center max-sm:text-center sm:grid-cols-[1fr_220px] xl:grid-cols-[1fr_276px] xl:gap-14"
              style={{
                opacity: on ? 1 : 0,
                filter: on ? "none" : "blur(8px)",
                transform: on ? "none" : `translateY(${i < index ? -26 : 26}px)`,
              }}
            >
              <div className="max-sm:order-2 lg:-mt-5">
                <p className="m-0 text-[10.5px] tracking-[.32em] text-[#fff3dc] uppercase [text-shadow:0_1px_8px_rgba(36,21,9,.55)] xl:text-[11.5px] xl:tracking-[.4em]">
                  {s.kicker}
                </p>
                <h2 className="mt-3.5 mb-0 font-serif text-[40px] leading-[1.02] font-normal text-[#fffdf9] [text-shadow:0_2px_4px_rgba(36,21,9,.35),0_8px_30px_rgba(36,21,9,.5)] sm:text-[44px] xl:text-[58px]">
                  {s.title}
                </h2>
                <p className="mt-3 mb-0 text-[15px] leading-[1.55] text-[#fffdf9] [text-shadow:0_1px_12px_rgba(36,21,9,.6)] xl:text-[17px]">
                  {s.text}
                </p>
                <div className="mt-[26px] flex flex-wrap items-center gap-[18px] max-sm:justify-center">
                  <Link
                    href={s.href}
                    className="inline-flex h-[52px] items-center rounded-md border-[1.5px] border-[rgba(255,253,249,.92)] bg-[rgba(36,21,9,.18)] px-[30px] text-[15px] font-medium text-[#fffdf9] no-underline backdrop-blur-[4px] transition-colors duration-300 hover:bg-[#fffdf9] hover:text-espresso"
                  >
                    {s.cta}
                  </Link>
                  {s.price && (
                    <span className="font-serif text-[26px] text-[#ffe7b8] [text-shadow:0_1px_10px_rgba(36,21,9,.6)]">
                      {s.price}
                    </span>
                  )}
                </div>
              </div>
              {s.image && (
                <Link
                  href={s.href}
                  aria-label={s.alt}
                  className="group relative block h-[293px] w-[220px] max-sm:order-1 lg:-mt-[46px] xl:h-[368px] xl:w-[276px]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -inset-3 rounded-[999px_999px_10px_10px] border border-[rgba(255,231,184,.75)]"
                  />
                  <span className="absolute inset-0 rounded-[999px_999px_6px_6px] bg-[#fffdf9] p-2 shadow-[0_30px_60px_rgba(36,21,9,.45)]">
                    <span className="relative block size-full overflow-hidden rounded-[999px_999px_3px_3px]">
                      <Image
                        src={s.image}
                        alt=""
                        fill
                        unoptimized
                        preload={i === 0}
                        loading={i === 0 ? undefined : "eager"}
                        sizes="276px"
                        className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]"
                        style={{ objectPosition: s.position }}
                      />
                    </span>
                  </span>
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-[30px] left-1/2 z-[4] flex -translate-x-1/2 gap-2 max-lg:bottom-[38px] max-lg:left-5 max-lg:translate-x-0 sm:max-lg:left-12">
        {slides.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            onClick={() => go(i)}
            className={`relative h-[9px] cursor-pointer rounded-full border-0 p-0 transition-[width,background-color] duration-[400ms] after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] ${
              i === index ? "w-[30px] bg-[#fffdf9]" : "w-[9px] bg-[rgba(255,253,249,.55)]"
            }`}
          />
        ))}
      </div>
      <div className="absolute right-5 bottom-[22px] z-[4] flex gap-2.5 sm:max-lg:right-12 lg:right-[212px] xl:right-[calc(292px-var(--po))]">
        {[
          { label: "Previous slide", to: index - 1, d: "M15 6l-6 6 6 6" },
          { label: "Next slide", to: index + 1, d: "M9 6l6 6-6 6" },
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            aria-label={b.label}
            onClick={() => go(b.to)}
            className={arrow}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-[18px] fill-none stroke-current stroke-[1.6]"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={b.d} />
            </svg>
          </button>
        ))}
      </div>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-[4] h-[3px] bg-[rgba(255,253,249,.18)]"
      >
        <span
          key={turn}
          className="hs-bar block h-full bg-[#e0c592]"
          onAnimationEnd={() => go(index + 1)}
        />
      </span>
    </>
  );
}
