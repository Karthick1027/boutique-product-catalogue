import { priceLine } from "@/lib/pricing";
import { MAX_BASKET_LINES, MAX_QUANTITY } from "@/lib/validation/schemas";
import type { PricedLine, Product } from "@/types";

/**
 * A basket line as stored in the browser. The snapshot records what the
 * customer saw when adding the item, so price changes can be explained.
 */
export type BasketLine = {
  lineId: string;
  productId: string;
  variantId: string | null;
  addOnIds: string[];
  quantity: number;
  inscription: string;
  snapshot: {
    name: string;
    slug: string;
    variantLabel: string | null;
    addOnLabels: string[];
    unitPricePaise: number;
    imageUrl: string | null;
  };
  addedAt: number;
};

export type NewBasketLine = Omit<BasketLine, "lineId" | "addedAt">;

/** Lines with the same product, option, add-ons and message are merged. */
export function configurationKey(line: Pick<BasketLine, "productId" | "variantId" | "addOnIds" | "inscription">): string {
  return [line.productId, line.variantId ?? "-", [...line.addOnIds].sort().join("+"), line.inscription.trim()].join("|");
}

function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity) || 1));
}

export type AddResult = { lines: BasketLine[]; status: "added" | "merged" | "full" };

export function addLine(lines: BasketLine[], line: NewBasketLine, makeId: () => string, now: number): AddResult {
  const key = configurationKey(line);
  const existing = lines.find((candidate) => configurationKey(candidate) === key);
  if (existing) {
    return {
      status: "merged",
      lines: lines.map((candidate) =>
        candidate === existing
          ? { ...candidate, quantity: clampQuantity(candidate.quantity + line.quantity), snapshot: line.snapshot }
          : candidate,
      ),
    };
  }
  if (lines.length >= MAX_BASKET_LINES) return { lines, status: "full" };
  return {
    status: "added",
    lines: [...lines, { ...line, quantity: clampQuantity(line.quantity), lineId: makeId(), addedAt: now }],
  };
}

export function updateQuantity(lines: BasketLine[], lineId: string, quantity: number): BasketLine[] {
  return lines.map((line) => (line.lineId === lineId ? { ...line, quantity: clampQuantity(quantity) } : line));
}

export function removeLine(lines: BasketLine[], lineId: string): BasketLine[] {
  return lines.filter((line) => line.lineId !== lineId);
}

/** Replaces a line after the customer edits its options. Merges into an identical line if one exists. */
export function replaceLine(lines: BasketLine[], lineId: string, next: NewBasketLine): BasketLine[] {
  const target = lines.find((line) => line.lineId === lineId);
  if (!target) return lines;
  const key = configurationKey(next);
  const duplicate = lines.find((line) => line.lineId !== lineId && configurationKey(line) === key);
  if (duplicate) {
    return lines
      .filter((line) => line.lineId !== lineId)
      .map((line) =>
        line === duplicate
          ? { ...line, quantity: clampQuantity(line.quantity + next.quantity), snapshot: next.snapshot }
          : line,
      );
  }
  return lines.map((line) => (line.lineId === lineId ? { ...line, ...next, quantity: clampQuantity(next.quantity) } : line));
}

export type ReconciledLine =
  | { line: BasketLine; status: "ok"; priced: PricedLine }
  | { line: BasketLine; status: "price_changed"; priced: PricedLine; previousUnitPricePaise: number }
  | { line: BasketLine; status: "unavailable"; reason: string };

/**
 * Re-prices every basket line against the current catalogue. Unavailable or
 * removed items are flagged rather than silently dropped, and price changes
 * are surfaced so the customer is never surprised.
 */
export function reconcileBasket(lines: BasketLine[], productsById: Map<string, Product>): ReconciledLine[] {
  return lines.map((line) => {
    const product = productsById.get(line.productId);
    if (!product) {
      return { line, status: "unavailable", reason: "This item is no longer on the menu." };
    }
    const result = priceLine(product, line);
    if (!result.ok) {
      return { line, status: "unavailable", reason: result.message };
    }
    if (result.line.unitPricePaise !== line.snapshot.unitPricePaise) {
      return {
        line,
        status: "price_changed",
        priced: result.line,
        previousUnitPricePaise: line.snapshot.unitPricePaise,
      };
    }
    return { line, status: "ok", priced: result.line };
  });
}

/** Sanitises data read back from localStorage, discarding anything malformed. */
export function parseStoredBasket(raw: unknown): BasketLine[] {
  if (!Array.isArray(raw)) return [];
  const isString = (value: unknown): value is string => typeof value === "string";
  return raw
    .filter((item): item is BasketLine => {
      if (!item || typeof item !== "object") return false;
      const line = item as Partial<BasketLine>;
      return (
        isString(line.lineId) &&
        isString(line.productId) &&
        (line.variantId === null || isString(line.variantId)) &&
        Array.isArray(line.addOnIds) &&
        line.addOnIds.every(isString) &&
        typeof line.quantity === "number" &&
        isString(line.inscription) &&
        !!line.snapshot &&
        isString(line.snapshot.name) &&
        typeof line.snapshot.unitPricePaise === "number"
      );
    })
    .slice(0, MAX_BASKET_LINES)
    .map((line) => ({ ...line, quantity: clampQuantity(line.quantity) }));
}
