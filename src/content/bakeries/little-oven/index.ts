import type { BakeryInput } from "../types";
import { demoCategories, demoProducts } from "./catalog";
import { home } from "./home";

/**
 * The Little Oven — warm sage-and-terracotta artisan bakery (the default design).
 * Products are labelled samples (isDemo) until replaced with the real menu.
 */
export const littleOven: BakeryInput = {
  id: "little-oven",
  brand: {
    name: "The Little Oven",
    shortName: "Little Oven",
    tagline: "Handcrafted treats, made with love.",
    description:
      "Freshly prepared cakes, pastries, cookies and baked treats from a home bakery. Browse the menu and send your order on WhatsApp.",
  },
  settings: {
    bakeryName: "The Little Oven",
    tagline: "Handcrafted treats, made with love.",
    whatsappNumber: "+918668038093",
  },
  heroImage: {
    src: "/images/hero-cake.webp",
    alt: "A two-tier vanilla celebration cake decorated with piped cream, fresh strawberries and raspberries",
    position: "64% center",
  },
  home,
  categories: demoCategories,
  products: demoProducts,
};
