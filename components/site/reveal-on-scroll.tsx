"use client";

import { useEffect } from "react";

/**
 * Adds `.in` to every `.rv` element as it scrolls into view, which plays the
 * reveal transitions defined in globals.css. Renders nothing visible.
 */
export function RevealOnScroll() {
  useEffect(() => {
    const showAll = () => document.querySelectorAll(".rv").forEach((el) => el.classList.add("in"));
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      showAll();
      return;
    }

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          io.unobserve(e.target);
        }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    const scan = () => document.querySelectorAll(".rv:not(.in)").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <noscript>
      <style>{".rv{opacity:1!important;transform:none!important}"}</style>
    </noscript>
  );
}
