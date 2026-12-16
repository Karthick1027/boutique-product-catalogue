export type Category = {
  id: string;
  slug: string;
  name: string;
};

export type Product = {
  id?: string;
  slug: string;
  name: string;
  description: string;
  categoryId: string;
  imageUrls: string[];
  price?: number;
  discountedPrice?: number;
  material?: string;
  addedAt?: string;
  sizes: string[];
  colours: string[];
  availability: "available" | "made-to-order" | "sold-out";
  isNew?: boolean;
  isFeatured?: boolean;
};

export const availabilityLabels: Record<Product["availability"], string> = {
  available: "Available",
  "made-to-order": "Made to order",
  "sold-out": "Sold out",
};

export type Catalog = { categories: Category[]; products: Product[] };
