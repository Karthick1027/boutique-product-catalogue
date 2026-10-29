import { describe, expect, it } from "vitest";
import { filterProducts, matchesQuery, paginate } from "@/lib/catalog/filter";
import { earliestOrderDate, formatLeadTime, latestOrderDate, toIsoDateInZone, validateOrderDate } from "@/lib/dates";
import { makeProduct, makeSimpleProduct } from "../support/fixtures";

// 2026-10-29 10:00 IST (a Thursday).
const now = new Date("2026-10-29T04:30:00Z");
const everyDay = [0, 1, 2, 3, 4, 5, 6];

describe("scheduling", () => {
  it("uses the bakery's time zone for 'today'", () => {
    expect(toIsoDateInZone(new Date("2026-10-28T20:00:00Z"))).toBe("2026-10-29"); // 01:30 IST
  });

  it("computes the earliest date from the lead time", () => {
    expect(earliestOrderDate(now, { leadTimeHours: 0, orderingDays: everyDay, maxAdvanceDays: 60 })).toBe("2026-10-29");
    expect(earliestOrderDate(now, { leadTimeHours: 24, orderingDays: everyDay, maxAdvanceDays: 60 })).toBe("2026-10-30");
    expect(earliestOrderDate(now, { leadTimeHours: 72, orderingDays: everyDay, maxAdvanceDays: 60 })).toBe("2026-11-01");
  });

  it("skips days the bakery doesn't take orders for", () => {
    // Friday 30th is closed, as is Saturday: next open day is Sunday 1 Nov.
    expect(earliestOrderDate(now, { leadTimeHours: 24, orderingDays: [0, 1, 2, 3, 4], maxAdvanceDays: 60 })).toBe("2026-11-01");
  });

  it("validates requested dates", () => {
    const rules = { leadTimeHours: 48, orderingDays: [1, 2, 3, 4, 5, 6], maxAdvanceDays: 30 };
    expect(validateOrderDate("2026-10-30", now, rules)).toMatch(/earliest available date/);
    expect(validateOrderDate("2026-11-01", now, rules)).toMatch(/doesn't take orders for Sundays/);
    expect(validateOrderDate("2026-11-02", now, rules)).toBeNull();
    expect(validateOrderDate(latestOrderDate(now, rules), now, rules)).toBeNull();
    expect(validateOrderDate("2026-12-30", now, rules)).toMatch(/within the next 30 days/);
    expect(validateOrderDate("2026-02-30", now, rules)).toBe("Choose a valid date.");
    expect(validateOrderDate("tomorrow", now, rules)).toBe("Choose a valid date.");
  });

  it("formats lead times", () => {
    expect(formatLeadTime(0)).toBe("same day");
    expect(formatLeadTime(24)).toBe("1 day");
    expect(formatLeadTime(72)).toBe("3 days");
    expect(formatLeadTime(36)).toBe("36 hours");
  });
});

describe("catalogue search, filtering and sorting", () => {
  const products = [
    makeProduct({ id: "a", name: "Chocolate Truffle Cake", categoryId: "cakes", isFeatured: false, displayOrder: 2 }),
    makeSimpleProduct({ id: "b", name: "Lemon Drizzle Loaf", categoryId: "cakes", basePricePaise: 42000, isFeatured: true, displayOrder: 5 }),
    makeSimpleProduct({ id: "c", name: "Crème Brûlée Jar", categoryId: "desserts", basePricePaise: 18000, displayOrder: 1 }),
    makeSimpleProduct({ id: "d", name: "Brownie Box", categoryId: "cookies", basePricePaise: 30000, availability: "unavailable", isFeatured: true }),
  ];

  it("searches by product name, ignoring case and accents", () => {
    expect(matchesQuery({ name: "Crème Brûlée Jar" }, "creme brulee")).toBe(true);
    expect(matchesQuery({ name: "Chocolate Truffle Cake" }, "truffle choc")).toBe(true);
    expect(matchesQuery({ name: "Chocolate Truffle Cake" }, "vanilla")).toBe(false);
    expect(filterProducts(products, { query: "LOAF" }).map((p) => p.id)).toEqual(["b"]);
  });

  it("filters by category", () => {
    expect(filterProducts(products, { categoryId: "cakes" }).map((p) => p.id).sort()).toEqual(["a", "b"]);
    expect(filterProducts(products, { categoryId: "cakes", query: "zzz" })).toEqual([]);
  });

  it("sorts by featured (available first), price and name", () => {
    expect(filterProducts(products, { sort: "featured" }).map((p) => p.id)).toEqual(["b", "c", "a", "d"]);
    expect(filterProducts(products, { sort: "price-asc" }).map((p) => p.id)).toEqual(["c", "d", "b", "a"]);
    expect(filterProducts(products, { sort: "price-desc" }).map((p) => p.id)).toEqual(["a", "b", "d", "c"]);
    expect(filterProducts(products, { sort: "name" }).map((p) => p.id)).toEqual(["d", "a", "c", "b"]);
  });

  it("paginates with a load-more model", () => {
    const items = Array.from({ length: 30 }, (_, index) => index);
    expect(paginate(items, 1, 12)).toMatchObject({ page: 1, pageCount: 3, hasMore: true, total: 30 });
    expect(paginate(items, 2, 12).items).toHaveLength(24);
    expect(paginate(items, 99, 12)).toMatchObject({ page: 3, hasMore: false });
    expect(paginate(items, 99, 12).items).toHaveLength(30);
    expect(paginate([], 1, 12)).toMatchObject({ page: 1, pageCount: 1, hasMore: false });
  });
});
