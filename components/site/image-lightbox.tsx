"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Photo = { url: string; alt: string };
type View = { scale: number; x: number; y: number };

const MIN = 1;
const MAX = 3;
const STEP = 1.5;
const RESET: View = { scale: 1, x: 0, y: 0 };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Full-screen photo viewer. Zoom with the wheel, a pinch, a double-click/tap or the +/− buttons;
 * drag to look around when zoomed; swipe, the arrows or ←/→ to change photo; Esc closes.
 */
export function ImageLightbox({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: Photo[];
  /** The photo to show, or null when closed. */
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(RESET);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ dist: 0, swipeX: 0, moved: false });
  const open = index !== null;
  const count = photos.length;
  const photo = open ? photos[index] : null;

  // Keep the picture inside the screen: it may only move as far as its zoomed size overhangs.
  const bound = useCallback((v: View): View => {
    const el = stage.current;
    if (!el || v.scale <= 1) return RESET;
    const maxX = (el.clientWidth * (v.scale - 1)) / 2;
    const maxY = (el.clientHeight * (v.scale - 1)) / 2;
    return { scale: v.scale, x: clamp(v.x, -maxX, maxX), y: clamp(v.y, -maxY, maxY) };
  }, []);

  /** Zoom to `next`, keeping the point (px, py) — relative to the screen centre — still. */
  const zoomAt = useCallback(
    (next: number, px = 0, py = 0) =>
      setView((v) => {
        const scale = clamp(next, MIN, MAX);
        const k = scale / v.scale;
        return bound({ scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
      }),
    [bound],
  );

  const fromCentre = (clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect();
    return [clientX - r.left - r.width / 2, clientY - r.top - r.height / 2] as const;
  };

  const go = useCallback(
    (step: number) => {
      if (index === null || count < 2) return;
      setView(RESET);
      onIndex((index + step + count) % count);
    },
    [index, count, onIndex],
  );

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && d.open) d.close();
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  // Wheel zoom needs a non-passive listener so the page behind doesn't scroll.
  useEffect(() => {
    const el = stage.current;
    if (!el || !open) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [px, py] = fromCentre(e.clientX, e.clientY);
      setView((v) => {
        const scale = clamp(v.scale * Math.exp(-e.deltaY * 0.0025), MIN, MAX);
        const k = scale / v.scale;
        return bound({ scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [open, bound]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "+" || e.key === "=") zoomAt(view.scale * STEP);
    else if (e.key === "-") zoomAt(view.scale / STEP);
    else if (e.key === "0") setView(RESET);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current.moved = false;
    if (pointers.current.size === 1) gesture.current.swipeX = 0;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (Math.abs(dx) + Math.abs(dy) > 2) gesture.current.moved = true;

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const [px, py] = fromCentre((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
      if (gesture.current.dist) zoomAt(view.scale * (dist / gesture.current.dist), px, py);
      gesture.current.dist = dist;
    } else if (view.scale > 1) {
      setView((v) => bound({ ...v, x: v.x + dx, y: v.y + dy }));
    } else {
      gesture.current.swipeX += dx;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) setDragging(false);
    if (pointers.current.size < 2) gesture.current.dist = 0;
    if (pointers.current.size === 0 && view.scale === 1) {
      const swipe = gesture.current.swipeX;
      if (Math.abs(swipe) > 60) go(swipe < 0 ? 1 : -1);
      gesture.current.swipeX = 0;
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (view.scale > 1) return setView(RESET);
    const [px, py] = fromCentre(e.clientX, e.clientY);
    zoomAt(2, px, py);
  };

  const btn =
    "flex size-11 cursor-pointer items-center justify-center rounded-full border border-cream/25 bg-black/40 text-cream backdrop-blur transition-colors hover:bg-cream hover:text-espresso disabled:cursor-default disabled:opacity-35 disabled:hover:bg-black/40 disabled:hover:text-cream";

  return (
    <dialog
      ref={dialog}
      aria-label="Photo viewer"
      onClose={() => {
        setView(RESET);
        onClose();
      }}
      onKeyDown={onKeyDown}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-[#140c07]/95 p-0 text-cream backdrop:bg-black/70"
    >
      {photo && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <span className="text-sm text-cream/75 tabular-nums">
              {count > 1 ? `${index! + 1} / ${count}` : ""}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={btn}
                aria-label="Zoom out"
                disabled={view.scale <= MIN}
                onClick={() => zoomAt(view.scale / STEP)}
              >
                <Icon d="M5 12h14" />
              </button>
              <button
                type="button"
                className={btn}
                aria-label="Zoom in"
                disabled={view.scale >= MAX}
                onClick={() => zoomAt(view.scale * STEP)}
              >
                <Icon d="M12 5v14M5 12h14" />
              </button>
              <button
                type="button"
                className={btn}
                aria-label="Close"
                onClick={() => dialog.current?.close()}
              >
                <Icon d="M6 6l12 12M18 6L6 18" />
              </button>
            </div>
          </div>

          <div
            ref={stage}
            className={`relative min-h-0 flex-1 touch-none overflow-hidden select-none ${view.scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={onDoubleClick}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- zoomed far past any fixed size */}
            <img
              key={photo.url}
              src={photo.url}
              alt={photo.alt}
              draggable={false}
              className="absolute inset-0 m-auto max-h-full max-w-full object-contain"
              style={{
                transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
                transition: dragging ? "none" : "transform .25s ease-out",
              }}
            />
            {count > 1 && (
              <>
                <button
                  type="button"
                  className={`${btn} absolute top-1/2 left-3 -translate-y-1/2 sm:left-6`}
                  aria-label="Previous photo"
                  onClick={() => go(-1)}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <Icon d="M15 5l-7 7 7 7" />
                </button>
                <button
                  type="button"
                  className={`${btn} absolute top-1/2 right-3 -translate-y-1/2 sm:right-6`}
                  aria-label="Next photo"
                  onClick={() => go(1)}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <Icon d="M9 5l7 7-7 7" />
                </button>
              </>
            )}
          </div>

          <p className="px-4 py-3 text-center text-xs text-cream/55">
            Scroll, pinch or double-tap to zoom · drag to move around
          </p>
        </div>
      )}
    </dialog>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5 fill-none stroke-current stroke-[1.7]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}
