import { categorySchema, productSchema } from "@/lib/validation/schemas";
import { home as littleOvenHome } from "../little-oven/home";
import type { BakeryInput } from "../types";

/**
 * Rose & Crumb — EXAMPLE bakery showing a second brand built from the same
 * code: blush pink and burgundy, premium celebration cakes. Its products are
 * labelled samples, and ordering stays unavailable until a real WhatsApp
 * number is added below.
 */

const STAMP = "2026-01-01T00:00:00.000Z";

const categories = [
  { id: "celebration-cakes", name: "Celebration Cakes", slug: "celebration-cakes", imageUrl: "/images/catalogue/rose-pistachio-cake.webp", description: "Tiered and statement cakes for big days." },
  { id: "cupcakes", name: "Cupcakes", slug: "cupcakes", imageUrl: "/images/catalogue/rose-lychee-cupcakes.webp", description: "Boxes of cupcakes for gifting and parties." },
].map((category, index) => categorySchema.parse({ ...category, displayOrder: index, isActive: true, isDemo: true }));

const products = [
  {
    id: "rose-pistachio-cake",
    imageUrls: ["/images/catalogue/rose-pistachio-cake.webp"],
    name: "Rose & Pistachio Cake",
    categoryId: "celebration-cakes",
    shortDescription: "Rose sponge, pistachio cream and dried petals.",
    description: "Layers of rose-scented sponge with pistachio cream, finished with crushed pistachios and dried rose petals.",
    basePricePaise: 180000,
    variants: [
      { id: "1kg", label: "1 kg", pricePaise: 180000, servings: "Serves 8–10", isAvailable: true },
      { id: "2kg", label: "2 kg", pricePaise: 340000, servings: "Serves 16–20", isAvailable: true },
    ],
    allowsInscription: true,
    isFeatured: true,
  },
  {
    id: "two-tier-blush-cake",
    imageUrls: ["/images/catalogue/two-tier-blush-cake.webp"],
    name: "Two-Tier Blush Cake",
    categoryId: "celebration-cakes",
    shortDescription: "Vanilla bean tiers with berry compote.",
    description: "Two tiers of vanilla bean sponge with berry compote and blush buttercream.",
    basePricePaise: 450000,
    leadTimeHours: 72,
    allowsInscription: true,
    isFeatured: true,
  },
  {
    id: "red-velvet-cupcakes",
    imageUrls: ["/images/catalogue/red-velvet-cupcakes.webp"],
    name: "Red Velvet Cupcakes",
    categoryId: "cupcakes",
    shortDescription: "Cream cheese frosting, box of 6.",
    description: "Classic red velvet cupcakes with cream cheese frosting.",
    basePricePaise: 72000,
    variants: [
      { id: "box-6", label: "Box of 6", pricePaise: 72000, servings: "", isAvailable: true },
      { id: "box-12", label: "Box of 12", pricePaise: 135000, servings: "", isAvailable: true },
    ],
    isBestseller: true,
  },
  {
    id: "rose-lychee-cupcakes",
    imageUrls: ["/images/catalogue/rose-lychee-cupcakes.webp"],
    name: "Rose & Lychee Cupcakes",
    categoryId: "cupcakes",
    shortDescription: "Floral buttercream, box of 6.",
    description: "Lychee sponge topped with rose buttercream.",
    basePricePaise: 78000,
  },
].map((product, index) =>
  productSchema.parse({
    slug: product.id,
    availability: "available",
    isPublished: true,
    displayOrder: index,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...product,
    isDemo: true,
  }),
);

export const roseAndCrumb: BakeryInput = {
  id: "rose-and-crumb",
  brand: {
    name: "Rose & Crumb",
    shortName: "Rose & Crumb",
    tagline: "Celebration cakes, beautifully made.",
    description: "Premium celebration cakes and cupcakes, made to order. Browse the menu and send your order on WhatsApp.",
  },
  settings: {
    bakeryName: "Rose & Crumb",
    tagline: "Celebration cakes, beautifully made.",
    // Add the bakery's number to enable ordering, e.g. "+91 98765 43210".
    whatsappNumber: "",
    minLeadTimeHours: 48,
  },
  theme: {
    primary: "#7a2e3a",
    secondary: "#c98a94",
    accent: "#b4485a",
    background: "#fbf5f4",
    surface: "#f5e6e4",
    text: "#3a2227",
  },
  heroImage: {
    src: "/images/catalogue/two-tier-blush-cake.webp",
    alt: "Two-tier celebration cake with blush pink buttercream",
  },
  customCakeImage: "/images/catalogue/rose-pistachio-cake.webp",
  home: {
    ...littleOvenHome,
    hero: {
      eyebrow: "Celebration cakes",
      headline: "Cakes for the moments that matter.",
      body: "Statement cakes and cupcakes, baked to order for birthdays, weddings and every celebration in between. Choose your cake and send your order on WhatsApp.",
      primaryCta: "See the cakes",
      secondaryCta: "Order on WhatsApp",
    },
  },
  categories,
  products,
};
