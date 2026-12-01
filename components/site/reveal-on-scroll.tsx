"use client";

import { useEffect } from "react";

const KINDS = [".rv", ".rvx", ".rvs", ".rvp", ".rvl"];
const ALL = KINDS.join(",");
const PENDING = KINDS.map((k) => `${k}:not(.in)`).join(",");

/**
 * Adds `.in` to every `.rv` element as it scrolls into view, which plays the
 * reveal transitions defined in globals.css. Renders nothing visible.
 */
export function RevealOnScroll() {
  useEffect(() => {
    const showAll = () => document.querySelectorAll(ALL).forEach((el) => el.classList.add("in"));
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
      { threshold: 0.14, rootMargin: "0px 0px -60px 0px" },
    );
    const scan = () => document.querySelectorAll(PENDING).forEach((el) => io.observe(el));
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
      <style>
        {
          ".rv,.rvx,.rvs,.rvp,.rvl{opacity:1!important;filter:none!important;transform:none!important}"
        }
      </style>
    </noscript>
  );
}
