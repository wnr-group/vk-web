"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The hero's background video with its play/pause button. Stays paused (showing the still) when
 * the visitor prefers reduced motion.
 */
export function HeroVideo({
  src,
  poster,
  buttonClassName = "",
}: {
  src: string;
  poster: string | null;
  buttonClassName?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.play().catch(() => {});
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-[3] overflow-hidden">
        <video
          ref={ref}
          src={src}
          poster={poster ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="hl-video"
        />
      </div>
      <button
        type="button"
        className={`hj-play z-[3] ${buttonClassName}`}
        onClick={toggle}
        aria-label={playing ? "Pause video" : "Play video"}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-4 fill-none stroke-current stroke-[1.6]"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {playing ? <path d="M9 6v12M15 6v12" /> : <path d="M8 5l11 7-11 7z" />}
        </svg>
      </button>
    </>
  );
}
