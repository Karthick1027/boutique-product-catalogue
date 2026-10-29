"use client";

import { useSyncExternalStore } from "react";
import {
  addLine,
  parseStoredBasket,
  removeLine,
  replaceLine,
  updateQuantity,
  type AddResult,
  type BasketLine,
  type NewBasketLine,
} from "./basket";

/**
 * Browser-only basket persisted in localStorage and synced across tabs.
 * Nothing here reserves stock or creates an order.
 */

const STORAGE_KEY = "little-oven:basket:v1";
const EMPTY: BasketLine[] = [];

let lines: BasketLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function readStorage(): BasketLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseStoredBasket(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  lines = readStorage();
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      lines = readStorage();
      emit();
    }
  });
}

function commit(next: BasketLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the basket still works for this visit.
  }
  emit();
}

function makeId(): string {
  // randomUUID is unavailable on non-secure origins (e.g. testing over LAN http).
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  ensureLoaded();
  return lines;
}

function getServerSnapshot() {
  return EMPTY;
}

const noopSubscribe = () => () => {};

export const basketActions = {
  add(line: NewBasketLine): AddResult["status"] {
    ensureLoaded();
    const result = addLine(lines, line, makeId, Date.now());
    if (result.status !== "full") commit(result.lines);
    return result.status;
  },
  setQuantity(lineId: string, quantity: number) {
    commit(updateQuantity(lines, lineId, quantity));
  },
  remove(lineId: string) {
    commit(removeLine(lines, lineId));
  },
  replace(lineId: string, next: NewBasketLine) {
    commit(replaceLine(lines, lineId, next));
  },
  clear() {
    commit(EMPTY);
  },
};

export function useBasket() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // False during server render and hydration, so the UI can avoid flashing an empty basket.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const itemCount = current.reduce((sum, line) => sum + line.quantity, 0);
  return { lines: current, hydrated, itemCount };
}
