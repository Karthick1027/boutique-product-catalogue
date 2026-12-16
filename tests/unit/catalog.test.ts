// @vitest-environment node

import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getCatalog } from "@/lib/data/catalog";
import { filterProducts, newArrivals } from "@/lib/catalog/filter";
import type { Product } from "@/types";

const saree: Product = {
  slug: "silk-saree",
  name: "Plum Silk Saree",
  description: "Silk saree",
  categoryId: "sarees",
  imageUrls: [],
  price: 1200,
  sizes: ["One size"],
  colours: ["Plum"],
  availability: "available",
  isNew: true,
};

const unpriced: Product = {
  ...saree,
  slug: "sage-kurti",
  name: "Sage Kurti",
  categoryId: "kurtis",
  colours: ["Sage"],
  price: undefined,
  isNew: false,
};

describe("boutique catalogue", () => {
  it("uses unique product routes, known categories, and existing local photos", () => {
    const { categories, products } = getCatalog();
    expect(new Set(products.map(({ slug }) => slug)).size).toBe(products.length);
    expect(new Set(products.map(({ id }) => id)).size).toBe(products.length);

    for (const product of products) {
      expect(product.id).toBeTruthy();
      expect(categories.some(({ id }) => id === product.categoryId)).toBe(true);
      expect(product.imageUrls.every((url) => !url.startsWith("/") || existsSync("public" + url))).toBe(true);
    }
  });

  it("combines a name search with a collection filter and keeps new arrivals in both categories", () => {
    const products = [saree, unpriced];
    expect(filterProducts(products, { query: "plum silk", categoryId: "sarees" })).toEqual([saree]);
    expect(filterProducts(products, { categoryId: newArrivals.id })).toEqual([saree]);
    expect(filterProducts(products, { query: "plum", categoryId: "kurtis" })).toEqual([]);
  });

  it.each(["price-asc", "price-desc"] as const)("lists items without prices after priced items (%s)", (sort) => {
    expect(filterProducts([unpriced, saree], { sort })).toEqual([saree, unpriced]);
  });
});
