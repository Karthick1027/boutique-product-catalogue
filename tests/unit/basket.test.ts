import { describe, expect, it } from "vitest";
import {
  addLine,
  configurationKey,
  parseStoredBasket,
  reconcileBasket,
  removeLine,
  replaceLine,
  updateQuantity,
  type BasketLine,
  type NewBasketLine,
} from "@/lib/cart/basket";
import { makeProduct, makeSimpleProduct } from "../support/fixtures";

let counter = 0;
const makeId = () => `line-${++counter}`;

function newLine(overrides: Partial<NewBasketLine> = {}): NewBasketLine {
  return {
    productId: "truffle",
    variantId: "1kg",
    addOnIds: ["candles"],
    quantity: 1,
    inscription: "",
    snapshot: { name: "Chocolate Truffle Cake", slug: "chocolate-truffle-cake", variantLabel: "1 kg", addOnLabels: ["Candles"], unitPricePaise: 125000, imageUrl: null },
    ...overrides,
  };
}

describe("basket operations", () => {
  it("adds new lines and merges identical configurations", () => {
    const first = addLine([], newLine(), makeId, 1);
    expect(first.status).toBe("added");
    const merged = addLine(first.lines, newLine({ quantity: 2, addOnIds: ["candles"] }), makeId, 2);
    expect(merged.status).toBe("merged");
    expect(merged.lines).toHaveLength(1);
    expect(merged.lines[0]!.quantity).toBe(3);

    const different = addLine(merged.lines, newLine({ inscription: "Happy Birthday" }), makeId, 3);
    expect(different.lines).toHaveLength(2);
  });

  it("treats add-on order as irrelevant when merging", () => {
    expect(configurationKey({ productId: "a", variantId: null, addOnIds: ["x", "y"], inscription: "" })).toBe(
      configurationKey({ productId: "a", variantId: null, addOnIds: ["y", "x"], inscription: " " }),
    );
  });

  it("clamps quantities between 1 and 50", () => {
    const { lines } = addLine([], newLine({ quantity: 49 }), makeId, 1);
    const merged = addLine(lines, newLine({ quantity: 10 }), makeId, 2).lines;
    expect(merged[0]!.quantity).toBe(50);
    expect(updateQuantity(merged, merged[0]!.lineId, 0)[0]!.quantity).toBe(1);
    expect(updateQuantity(merged, merged[0]!.lineId, 7)[0]!.quantity).toBe(7);
  });

  it("removes and replaces lines", () => {
    const { lines } = addLine([], newLine(), makeId, 1);
    const withSecond = addLine(lines, newLine({ variantId: "500g" }), makeId, 2).lines;
    expect(removeLine(withSecond, withSecond[0]!.lineId)).toHaveLength(1);

    const edited = replaceLine(withSecond, withSecond[1]!.lineId, newLine({ variantId: "500g", addOnIds: [], quantity: 4 }));
    expect(edited[1]).toMatchObject({ variantId: "500g", addOnIds: [], quantity: 4, lineId: withSecond[1]!.lineId });

    // Editing a line to match another merges the two.
    const mergedEdit = replaceLine(withSecond, withSecond[1]!.lineId, newLine({ quantity: 2 }));
    expect(mergedEdit).toHaveLength(1);
    expect(mergedEdit[0]!.quantity).toBe(3);
  });
});

describe("reconciling with the live catalogue", () => {
  const products = new Map([
    ["truffle", makeProduct()],
    ["loaf", makeSimpleProduct()],
  ]);

  it("re-prices lines and flags price changes", () => {
    const { lines } = addLine([], newLine({ snapshot: { ...newLine().snapshot, unitPricePaise: 100000 } }), makeId, 1);
    const [entry] = reconcileBasket(lines, products);
    expect(entry!.status).toBe("price_changed");
    if (entry!.status === "price_changed") {
      expect(entry.previousUnitPricePaise).toBe(100000);
      expect(entry.priced.unitPricePaise).toBe(125000);
    }
  });

  it("returns ok when the price is unchanged", () => {
    const { lines } = addLine([], newLine(), makeId, 1);
    expect(reconcileBasket(lines, products)[0]!.status).toBe("ok");
  });

  it("flags removed products and unavailable options", () => {
    const removed = addLine([], newLine({ productId: "gone" }), makeId, 1).lines;
    expect(reconcileBasket(removed, products)[0]).toMatchObject({ status: "unavailable", reason: "This item is no longer on the menu." });

    const unavailable = addLine([], newLine({ variantId: "2kg" }), makeId, 1).lines;
    expect(reconcileBasket(unavailable, products)[0]!.status).toBe("unavailable");

    const soldOut = new Map([["truffle", makeProduct({ availability: "unavailable" })]]);
    expect(reconcileBasket(addLine([], newLine(), makeId, 1).lines, soldOut)[0]!.status).toBe("unavailable");
  });
});

describe("stored basket parsing", () => {
  it("discards malformed entries and clamps quantities", () => {
    const valid: BasketLine = { ...newLine({ quantity: 500 }), lineId: "a", addedAt: 1 };
    const parsed = parseStoredBasket([valid, { lineId: 1 }, null, "x", { ...valid, addOnIds: [1] }]);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]!.quantity).toBe(50);
    expect(parseStoredBasket({ not: "an array" })).toEqual([]);
  });
});
