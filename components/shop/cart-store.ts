"use client";

import { useSyncExternalStore } from "react";
import { cartSchema, lineKey, type CartLine } from "@/lib/shop";

const KEY = "vk_cart_v1";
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
  const result = cartSchema.safeParse(parsed);
  cachedLines = result.success ? result.data : EMPTY;
  return cachedLines;
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch (error) {
    void error;
  }
  listeners.forEach((l) => l());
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

export function addToCart(line: CartLine) {
  const lines = snapshot();
  const key = lineKey(line);
  const existing = lines.find((l) => lineKey(l) === key);
  write(
    existing
      ? lines.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l))
      : [...lines, line],
  );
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
  write(rest);
  addToCart({ ...line, polish });
}

export function removeLine(key: string) {
  write(snapshot().filter((l) => lineKey(l) !== key));
}

export function replaceCart(lines: CartLine[]) {
  write(lines);
}

export function clearCart() {
  write([]);
}
