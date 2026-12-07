"use client";

import { useSyncExternalStore } from "react";
import { savedCartSchema, MAX_CART_LINES, lineKey, type CartLine } from "@/lib/shop";

const KEY = "vk_cart_v1";
const CHECKOUT_KEY = "vk_pending_cart_v1";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedLines: CartLine[] = EMPTY;

function readRaw() {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function snapshot(): CartLine[] {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedLines;
  cachedRaw = raw;
  let parsed: unknown = [];
  try {
    parsed = raw ? JSON.parse(raw) : [];
  } catch {
    parsed = [];
  }
  const result = savedCartSchema.safeParse(parsed);
  cachedLines = result.success ? result.data : EMPTY;
  return cachedLines;
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.removeItem(CHECKOUT_KEY);
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    return "Your cart could not be saved. Please check browser storage and try again.";
  }
  listeners.forEach((l) => l());
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.qty, 0);
}

function mergeLine(lines: CartLine[], line: CartLine) {
  const key = lineKey(line);
  const existing = lines.find((l) => lineKey(l) === key);
  return existing
    ? lines.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l))
    : [...lines, line];
}

export function addToCart(line: CartLine) {
  const lines = snapshot();
  const next = mergeLine(lines, line);
  if (next.length > MAX_CART_LINES && next.length > lines.length)
    return `Your cart holds up to ${MAX_CART_LINES} different items. Remove one to add another.`;
  return write(next);
}

export function setLineQty(key: string, qty: number) {
  write(
    snapshot().map((l) => (lineKey(l) === key ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l)),
  );
}

export function setLinePolish(key: string, polish: boolean) {
  const lines = snapshot();
  const line = lines.find((l) => lineKey(l) === key);
  if (!line) return;
  const rest = lines.filter((l) => lineKey(l) !== key);
  write(mergeLine(rest, { ...line, polish }));
}

export function removeLine(key: string) {
  write(snapshot().filter((l) => lineKey(l) !== key));
}

export function replaceCart(lines: CartLine[]) {
  write(lines);
}

export function rememberCheckout(orderNo: string, submittedCart: string) {
  try {
    if (JSON.stringify(snapshot()) === submittedCart)
      window.localStorage.setItem(CHECKOUT_KEY, orderNo);
  } catch {
    // Payment can continue when browser storage is unavailable.
  }
}

export function clearPurchasedCart(orderNo: string) {
  try {
    if (window.localStorage.getItem(CHECKOUT_KEY) === orderNo) write([]);
  } catch {
    // Leave the cart intact if the checkout marker cannot be read.
  }
}
