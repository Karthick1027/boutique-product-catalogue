import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogBrowser } from "@/components/products/catalog-browser";
import { ProductCard } from "@/components/products/product-card";
import { ProductConfigurator } from "@/components/products/product-configurator";
import { basketActions } from "@/lib/cart/store";
import { categorySchema } from "@/lib/validation/schemas";
import { makeProduct, makeSimpleProduct } from "../support/fixtures";

const navigation = vi.hoisted(() => ({ params: new URLSearchParams(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => navigation.params,
  usePathname: () => "/menu",
  useRouter: () => ({ replace: navigation.replace, push: vi.fn(), refresh: vi.fn() }),
}));

beforeEach(() => {
  basketActions.clear();
  navigation.params = new URLSearchParams();
  navigation.replace.mockReset();
  vi.spyOn(window.history, "replaceState");
});

describe("ProductCard", () => {
  it("renders name, link, 'from' price and configured badges only", () => {
    render(<ProductCard product={makeProduct({ isBestseller: true })} categoryName="Cakes" categorySlug="cakes" />);
    expect(screen.getByRole("link", { name: "Chocolate Truffle Cake" })).toHaveAttribute("href", "/products/chocolate-truffle-cake");
    expect(screen.getByText("₹650")).toBeInTheDocument();
    expect(screen.getByText("From")).toBeInTheDocument();
    expect(screen.getByText("Bestseller")).toBeInTheDocument();
    expect(screen.queryByText("Seasonal")).not.toBeInTheDocument();
    expect(screen.queryByText("Eggless")).not.toBeInTheDocument();
    expect(screen.queryByText("Sample item")).not.toBeInTheDocument();
  });

  it("labels unavailable, sample and verified dietary products", () => {
    render(
      <ProductCard
        product={makeSimpleProduct({ availability: "unavailable", isDemo: true, dietaryLabels: ["eggless"] })}
        categoryName="Cakes"
        categorySlug="cakes"
      />,
    );
    expect(screen.getByText("Currently unavailable")).toBeInTheDocument();
    expect(screen.getByText("Sample item")).toBeInTheDocument();
    expect(screen.getByText("Eggless")).toBeInTheDocument();
    expect(screen.queryByText("From")).not.toBeInTheDocument();
  });
});

describe("ProductConfigurator", () => {
  it("updates the total as the option, add-ons and quantity change, then adds to the basket", async () => {
    const user = userEvent.setup();
    render(<ProductConfigurator product={makeProduct()} />);
    const total = () => screen.getByText("Total").nextElementSibling?.textContent;

    expect(screen.getByRole("radio", { name: /500 g/ })).toBeChecked();
    expect(total()).toBe("₹650");

    await user.click(screen.getByRole("radio", { name: /1 kg/ }));
    expect(total()).toBe("₹1,200");

    await user.click(screen.getByRole("checkbox", { name: /Candles/ }));
    expect(total()).toBe("₹1,250");

    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(total()).toBe("₹2,500");
    expect(screen.getByText("₹1,250 each")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Message on the cake/), "Happy Birthday");
    await user.click(screen.getByRole("button", { name: "Add to basket" }));

    expect(screen.getByText("Added to your basket")).toBeInTheDocument();
    const stored = JSON.parse(window.localStorage.getItem("little-oven:basket:v1") ?? "[]");
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ productId: "truffle", variantId: "1kg", addOnIds: ["candles"], quantity: 2, inscription: "Happy Birthday" });
    expect(stored[0].snapshot.unitPricePaise).toBe(125000);
  });

  it("disables unavailable options and add-ons", () => {
    render(<ProductConfigurator product={makeProduct()} />);
    expect(screen.getByRole("radio", { name: /2 kg/ })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /Sparkler/ })).toBeDisabled();
  });

  it("limits the cake message to the configured length", () => {
    render(<ProductConfigurator product={makeProduct()} />);
    expect(screen.getByLabelText(/Message on the cake/)).toHaveAttribute("maxLength", "20");
  });

  it("does not offer ordering for an unavailable product", () => {
    render(<ProductConfigurator product={makeProduct({ availability: "unavailable" })} />);
    expect(screen.getByText("Currently unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add to basket" })).not.toBeInTheDocument();
  });
});

describe("CatalogBrowser", () => {
  const categories = [
    categorySchema.parse({ id: "cakes", name: "Cakes", slug: "cakes" }),
    categorySchema.parse({ id: "cookies", name: "Cookies", slug: "cookies" }),
  ];
  const products = [
    makeProduct(),
    makeSimpleProduct(),
    makeSimpleProduct({ id: "cookie", name: "Oat Cookies", slug: "oat-cookies", categoryId: "cookies", basePricePaise: 30000 }),
  ];

  it("lists products and filters by search instantly", async () => {
    const user = userEvent.setup();
    render(<CatalogBrowser products={products} categories={categories} />);
    expect(screen.getAllByRole("article")).toHaveLength(3);
    await user.type(screen.getByRole("searchbox", { name: /Search products/ }), "lemon");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText(/Showing 1 of 1 product/)).toBeInTheDocument();
  });

  it("shows only the category from the URL and updates the URL when a category is chosen", async () => {
    navigation.params = new URLSearchParams("category=cookies");
    const user = userEvent.setup();
    render(<CatalogBrowser products={products} categories={categories} />);
    const grid = screen.getByRole("list");
    expect(within(grid).getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Cookies/ })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: /^Cakes/ }));
    expect(window.history.replaceState).toHaveBeenCalledWith(null, "", "/menu?category=cakes");
  });

  it("shows an empty state with a way to clear filters", async () => {
    const user = userEvent.setup();
    render(<CatalogBrowser products={products} categories={categories} />);
    await user.type(screen.getByRole("searchbox", { name: /Search products/ }), "pizza");
    expect(screen.getByRole("heading", { name: "No treats match your search" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("loads more products in pages of 12", async () => {
    const many = Array.from({ length: 15 }, (_, index) =>
      makeSimpleProduct({ id: `p${index}`, name: `Treat ${index}`, slug: `treat-${index}`, displayOrder: index }),
    );
    const user = userEvent.setup();
    render(<CatalogBrowser products={many} categories={categories} />);
    expect(screen.getAllByRole("article")).toHaveLength(12);
    await user.click(screen.getByRole("button", { name: "Show more treats" }));
    expect(window.history.replaceState).toHaveBeenCalledWith(null, "", "/menu?page=2");
  });
});
