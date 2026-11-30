"use client";

import { useEffect, useRef, type CSSProperties } from "react";

function rotatePoint(x: number, y: number, deg: number) {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return `${(100 + (x - 100) * c - (y - 100) * s).toFixed(1)} ${(100 + (x - 100) * s + (y - 100) * c).toFixed(1)}`;
}

function petal(deg: number, q: number[][]) {
  const p = q.map(([x, y]) => rotatePoint(x, y, deg));
  return `M${p[0]} C${p[1]} ${p[2]} ${p[3]} C${p[4]} ${p[5]} ${p[6]} Z`;
}

const OUTER = [
  [100, 100],
  [88, 72],
  [90, 42],
  [100, 16],
  [110, 42],
  [112, 72],
  [100, 100],
];
const INNER = [
  [100, 100],
  [93, 84],
  [94, 64],
  [100, 50],
  [106, 64],
  [107, 84],
  [100, 100],
];
const PETALS = Array.from(
  { length: 12 },
  (_, k) => `${petal(k * 30, OUTER)} ${petal(k * 30 + 15, INNER)}`,
).join(" ");

/** Decorative line-art mandala that slowly rotates as the page scrolls. */
export function Mandala({
  size,
  speed,
  opacity,
  style,
}: {
  size: number;
  /** Degrees of rotation per pixel scrolled; negative turns the other way. */
  speed: number;
  opacity: number;
  style: CSSProperties;
}) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      el.style.transform = `rotate(${(window.scrollY * speed).toFixed(2)}deg)`;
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
  }, [speed]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      aria-hidden="true"
      className="pointer-events-none absolute transition-transform duration-200 ease-linear max-md:hidden"
      style={{ opacity, ...style }}
    >
      <g fill="none" stroke="#A9802F" strokeWidth=".7">
        <circle cx="100" cy="100" r="97" />
        <circle cx="100" cy="100" r="89" strokeDasharray="1.5 3.5" />
        <path d={PETALS} />
        <circle cx="100" cy="100" r="18" />
        <circle cx="100" cy="100" r="7" />
      </g>
    </svg>
  );
}
