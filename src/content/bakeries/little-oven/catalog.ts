import { categorySchema, productSchema } from "@/lib/validation/schemas";
import type { Category, Product } from "@/types";

/**
 * DEMO CONTENT — sample categories and products for previewing the design.
 *
 * These are not real offerings of any bakery. Every record is flagged with
 * `isDemo: true`, which shows a "Sample" badge on the storefront. The owner
 * can remove all demo records from the admin dashboard once real products
 * have been added.
 */

const DEMO_TIMESTAMP = "2026-01-01T00:00:00.000Z";

const rawCategories = [
  { id: "cakes", name: "Cakes", slug: "cakes", imageUrl: "/images/catalogue/chocolate-truffle-cake.webp", description: "Everyday cakes and tea-time loaves." },
  { id: "birthday-cakes", name: "Birthday Cakes", slug: "birthday-cakes", imageUrl: "/images/catalogue/rainbow-sprinkle-birthday-cake.webp", description: "Celebration cakes with a personal message." },
  { id: "custom-cakes", name: "Custom & Theme Cakes", slug: "custom-cakes", imageUrl: "/images/catalogue/theme-cake-consultation.webp", description: "Designed with you for the occasion." },
  { id: "anniversary-wedding", name: "Anniversary & Wedding", slug: "anniversary-wedding", imageUrl: "/images/catalogue/floral-anniversary-cake.webp", description: "Elegant cakes for milestone moments." },
  { id: "pastries-cupcakes", name: "Pastries & Cupcakes", slug: "pastries-cupcakes", imageUrl: "/images/catalogue/vanilla-bean-cupcakes.webp", description: "Individual treats and party boxes." },
  { id: "cookies-brownies", name: "Cookies & Brownies", slug: "cookies-brownies", imageUrl: "/images/catalogue/brown-butter-choc-chip-cookies.webp", description: "Crisp, chewy and fudgy bakes." },
  { id: "breads-savouries", name: "Breads & Savouries", slug: "breads-savouries", imageUrl: "/images/catalogue/sourdough-country-loaf.webp", description: "Loaves, buns and savoury bakes." },
  { id: "desserts-hampers", name: "Desserts & Gift Hampers", slug: "desserts-hampers", imageUrl: "/images/catalogue/celebration-gift-hamper.webp", description: "Jars, tarts and thoughtful gift boxes." },
  { id: "seasonal-festive", name: "Seasonal & Festive", slug: "seasonal-festive", imageUrl: "/images/catalogue/festive-cookie-box.webp", description: "Limited bakes for the season." },
];

export const demoCategories: Category[] = rawCategories.map((category, index) =>
  categorySchema.parse({ ...category, displayOrder: index, isActive: true, isDemo: true }),
);

const candles = { id: "candles", label: "Birthday candles", pricePaise: 5000, isAvailable: true };
const topper = { id: "topper", label: "Message topper", pricePaise: 15000, isAvailable: true };
const giftBox = { id: "gift-box", label: "Gift packaging", pricePaise: 8000, isAvailable: true };
const extraFrosting = { id: "extra-frosting", label: "Extra frosting", pricePaise: 10000, isAvailable: true };

const cakeSizes = (half: number, one: number, oneHalf?: number) => [
  { id: "500g", label: "500 g", pricePaise: half, servings: "Serves 4–6", isAvailable: true },
  { id: "1kg", label: "1 kg", pricePaise: one, servings: "Serves 8–10", isAvailable: true },
  ...(oneHalf ? [{ id: "1-5kg", label: "1.5 kg", pricePaise: oneHalf, servings: "Serves 12–15", isAvailable: true }] : []),
];

const demoAllergenNote =
  "Sample allergen statement for the demo: contains wheat (gluten), milk and nuts. Replace with the bakery's verified information.";

const rawProducts: Partial<Product>[] = [
  {
    id: "chocolate-truffle-cake",
    imageUrls: ["/images/catalogue/chocolate-truffle-cake.webp"],
    name: "Chocolate Truffle Cake",
    categoryId: "cakes",
    shortDescription: "Layers of moist chocolate sponge and silky dark ganache.",
    description:
      "A deep, rich chocolate sponge layered with whipped dark chocolate ganache and finished with a glossy truffle glaze. A favourite for every kind of celebration.",
    basePricePaise: 65000,
    variants: cakeSizes(65000, 120000, 175000),
    addOns: [candles, topper, giftBox],
    isFeatured: true,
    isBestseller: true,
    allowsInscription: true,
    inscriptionMaxLength: 30,
    allergens: demoAllergenNote,
  },
  {
    id: "classic-vanilla-sponge",
    imageUrls: ["/images/catalogue/classic-vanilla-sponge.webp"],
    name: "Classic Vanilla Sponge",
    categoryId: "cakes",
    shortDescription: "Light vanilla sponge with fresh cream and berry compote.",
    description: "A soft vanilla bean sponge filled with lightly sweetened fresh cream and a bright mixed-berry compote.",
    basePricePaise: 55000,
    variants: cakeSizes(55000, 99000),
    addOns: [candles, extraFrosting],
    allowsInscription: true,
    dietaryLabels: ["eggless"],
  },
  {
    id: "lemon-drizzle-loaf",
    imageUrls: ["/images/catalogue/lemon-drizzle-loaf.webp"],
    name: "Lemon Drizzle Loaf",
    categoryId: "cakes",
    shortDescription: "Zesty tea-time loaf soaked in lemon syrup.",
    description: "A buttery loaf cake flavoured with fresh lemon zest and soaked in a tangy lemon syrup while warm.",
    basePricePaise: 42000,
    addOns: [giftBox],
  },
  {
    id: "rainbow-sprinkle-birthday-cake",
    imageUrls: ["/images/catalogue/rainbow-sprinkle-birthday-cake.webp"],
    name: "Rainbow Sprinkle Birthday Cake",
    categoryId: "birthday-cakes",
    shortDescription: "Funfetti sponge with vanilla buttercream and sprinkles.",
    description: "A cheerful vanilla funfetti sponge wrapped in whipped vanilla buttercream and finished with rainbow sprinkles.",
    basePricePaise: 75000,
    variants: cakeSizes(75000, 135000, 190000),
    addOns: [candles, topper, giftBox],
    isFeatured: true,
    allowsInscription: true,
    leadTimeHours: 48,
  },
  {
    id: "red-velvet-celebration-cake",
    imageUrls: ["/images/catalogue/red-velvet-celebration-cake.webp"],
    name: "Red Velvet Celebration Cake",
    categoryId: "birthday-cakes",
    shortDescription: "Velvety cocoa sponge with cream cheese frosting.",
    description: "Tender red velvet layers with a tangy cream cheese frosting, decorated with velvet crumbs.",
    basePricePaise: 80000,
    variants: cakeSizes(80000, 145000),
    addOns: [candles, topper],
    isBestseller: true,
    allowsInscription: true,
  },
  {
    id: "theme-cake-consultation",
    imageUrls: ["/images/catalogue/theme-cake-consultation.webp"],
    name: "Theme Cake (Design Your Own)",
    categoryId: "custom-cakes",
    shortDescription: "A starting price for themed designs — final quote on WhatsApp.",
    description:
      "Tell us the theme, colours and characters you have in mind. The price shown is a starting point for a simple 1 kg theme cake; the bakery confirms the final design and price on WhatsApp.",
    basePricePaise: 180000,
    addOns: [candles, topper],
    allowsInscription: true,
    leadTimeHours: 96,
    isFeatured: true,
  },
  {
    id: "floral-anniversary-cake",
    imageUrls: ["/images/catalogue/floral-anniversary-cake.webp"],
    name: "Floral Anniversary Cake",
    categoryId: "anniversary-wedding",
    shortDescription: "Two-layer cake with buttercream flowers.",
    description: "An elegant two-layer cake piped with soft buttercream florals in muted, romantic tones.",
    basePricePaise: 160000,
    variants: [
      { id: "1kg", label: "1 kg", pricePaise: 160000, servings: "Serves 8–10", isAvailable: true },
      { id: "2kg", label: "2 kg (two tier)", pricePaise: 320000, servings: "Serves 18–22", isAvailable: true },
    ],
    addOns: [topper, giftBox],
    allowsInscription: true,
    leadTimeHours: 72,
  },
  {
    id: "semi-naked-wedding-cake",
    imageUrls: ["/images/catalogue/semi-naked-wedding-cake.webp"],
    name: "Semi-Naked Wedding Cake",
    categoryId: "anniversary-wedding",
    shortDescription: "Rustic tiers dressed with seasonal fruit and flowers.",
    description: "Lightly frosted sponge tiers decorated with seasonal fruit and edible flowers. Tier sizes are confirmed during consultation.",
    basePricePaise: 450000,
    leadTimeHours: 168,
    availability: "unavailable",
  },
  {
    id: "vanilla-bean-cupcakes",
    imageUrls: ["/images/catalogue/vanilla-bean-cupcakes.webp"],
    name: "Vanilla Bean Cupcakes",
    categoryId: "pastries-cupcakes",
    shortDescription: "Soft cupcakes with swirled vanilla buttercream.",
    description: "Vanilla bean cupcakes topped with a generous swirl of buttercream.",
    basePricePaise: 45000,
    variants: [
      { id: "box-6", label: "Box of 6", pricePaise: 45000, servings: "", isAvailable: true },
      { id: "box-12", label: "Box of 12", pricePaise: 85000, servings: "", isAvailable: true },
    ],
    addOns: [giftBox, extraFrosting],
    isBestseller: true,
  },
  {
    id: "salted-caramel-eclairs",
    imageUrls: ["/images/catalogue/salted-caramel-eclairs.webp"],
    name: "Salted Caramel Éclairs",
    categoryId: "pastries-cupcakes",
    shortDescription: "Choux pastry filled with salted caramel cream.",
    description: "Crisp choux pastry piped with salted caramel crème pâtissière and glazed with caramel.",
    basePricePaise: 36000,
    variants: [
      { id: "box-4", label: "Box of 4", pricePaise: 36000, servings: "", isAvailable: true },
      { id: "box-8", label: "Box of 8", pricePaise: 68000, servings: "", isAvailable: false },
    ],
  },
  {
    id: "brown-butter-choc-chip-cookies",
    imageUrls: ["/images/catalogue/brown-butter-choc-chip-cookies.webp"],
    name: "Brown Butter Choc-Chip Cookies",
    categoryId: "cookies-brownies",
    shortDescription: "Chewy centres, crisp edges and dark chocolate chunks.",
    description: "Made with nutty brown butter and plenty of dark chocolate chunks, finished with a pinch of sea salt.",
    basePricePaise: 40000,
    variants: [
      { id: "box-6", label: "Box of 6", pricePaise: 40000, servings: "", isAvailable: true },
      { id: "box-12", label: "Box of 12", pricePaise: 76000, servings: "", isAvailable: true },
    ],
    addOns: [giftBox],
    isFeatured: true,
    isBestseller: true,
    dietaryLabels: ["eggless"],
  },
  {
    id: "fudgy-walnut-brownies",
    imageUrls: ["/images/catalogue/fudgy-walnut-brownies.webp"],
    name: "Fudgy Walnut Brownies",
    categoryId: "cookies-brownies",
    shortDescription: "Dense, fudgy squares with toasted walnuts.",
    description: "Dark chocolate brownies with a crackly top, fudgy centre and toasted walnuts.",
    basePricePaise: 48000,
    variants: [
      { id: "box-6", label: "Box of 6", pricePaise: 48000, servings: "", isAvailable: true },
      { id: "box-9", label: "Box of 9", pricePaise: 69000, servings: "", isAvailable: true },
    ],
    addOns: [giftBox],
    allergens: demoAllergenNote,
  },
  {
    id: "sourdough-country-loaf",
    imageUrls: ["/images/catalogue/sourdough-country-loaf.webp"],
    name: "Sourdough Country Loaf",
    categoryId: "breads-savouries",
    shortDescription: "Slow-fermented loaf with a crackling crust.",
    description: "A naturally leavened loaf fermented overnight for an open crumb and deep, tangy flavour.",
    basePricePaise: 28000,
    leadTimeHours: 48,
  },
  {
    id: "herb-cheese-buns",
    imageUrls: ["/images/catalogue/herb-cheese-buns.webp"],
    name: "Herb & Cheese Buns",
    categoryId: "breads-savouries",
    shortDescription: "Pillowy buns with herbs and melted cheese.",
    description: "Soft milk-bread buns rolled with garden herbs and topped with melted cheese.",
    basePricePaise: 24000,
    variants: [{ id: "pack-4", label: "Pack of 4", pricePaise: 24000, servings: "", isAvailable: true }],
    dietaryLabels: ["vegetarian"],
  },
  {
    id: "tiramisu-jar",
    imageUrls: ["/images/catalogue/tiramisu-jar.webp"],
    name: "Tiramisu Jar",
    categoryId: "desserts-hampers",
    shortDescription: "Coffee-soaked sponge with mascarpone cream.",
    description: "Layers of coffee-soaked sponge and mascarpone cream dusted with cocoa, served in a reusable jar.",
    basePricePaise: 22000,
    variants: [
      { id: "single", label: "Single jar", pricePaise: 22000, servings: "", isAvailable: true },
      { id: "set-4", label: "Set of 4", pricePaise: 82000, servings: "", isAvailable: true },
    ],
  },
  {
    id: "celebration-gift-hamper",
    imageUrls: ["/images/catalogue/celebration-gift-hamper.webp"],
    name: "Celebration Gift Hamper",
    categoryId: "desserts-hampers",
    shortDescription: "Cookies, brownies and a mini loaf in a keepsake box.",
    description: "A curated keepsake box with cookies, brownies and a mini loaf cake. Contents may vary with the season.",
    basePricePaise: 150000,
    addOns: [{ id: "greeting-card", label: "Handwritten card", pricePaise: 5000, isAvailable: true }],
    allowsInscription: true,
    inscriptionMaxLength: 60,
    isFeatured: true,
  },
  {
    id: "plum-cake",
    imageUrls: ["/images/catalogue/plum-cake.webp"],
    name: "Spiced Plum Cake",
    categoryId: "seasonal-festive",
    shortDescription: "Festive fruit cake with warm spices.",
    description: "A traditional festive cake rich with soaked dried fruit, nuts and warming spices.",
    basePricePaise: 60000,
    variants: cakeSizes(60000, 110000),
    addOns: [giftBox],
    isSeasonal: true,
    leadTimeHours: 72,
  },
  {
    id: "festive-cookie-box",
    imageUrls: ["/images/catalogue/festive-cookie-box.webp"],
    name: "Festive Cookie Box",
    categoryId: "seasonal-festive",
    shortDescription: "Assorted decorated cookies for gifting.",
    description: "An assortment of iced and spiced cookies, packed for gifting.",
    basePricePaise: 65000,
    addOns: [{ id: "greeting-card", label: "Handwritten card", pricePaise: 5000, isAvailable: true }],
    isSeasonal: true,
  },
];

export const demoProducts: Product[] = rawProducts.map((product, index) =>
  productSchema.parse({
    slug: product.id,
    availability: "available",
    isPublished: true,
    displayOrder: index,
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
    ...product,
    isDemo: true,
  }),
);
