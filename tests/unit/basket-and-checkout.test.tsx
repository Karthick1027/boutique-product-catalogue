import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BasketView } from "@/components/cart/basket-view";
import { CheckoutForm } from "@/components/forms/checkout-form";
import { MobileNav } from "@/components/layout/mobile-nav";
import { basketActions } from "@/lib/cart/store";
import type { NewBasketLine } from "@/lib/cart/basket";
import { categorySchema } from "@/lib/validation/schemas";
import { makeProduct, makeSettings, makeSimpleProduct } from "../support/fixtures";

const submitOrderInquiry = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/inquiries", () => ({ submitOrderInquiry, submitCustomCakeInquiry: vi.fn() }));

const products = [makeProduct(), makeSimpleProduct()];
const categories = [categorySchema.parse({ id: "cakes", name: "Cakes", slug: "cakes" })];

function line(overrides: Partial<NewBasketLine> = {}): NewBasketLine {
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

beforeEach(() => {
  basketActions.clear();
  submitOrderInquiry.mockReset();
});

describe("BasketView", () => {
  const view = () => render(<BasketView products={products} categories={categories} deliveryFee={{ mode: "quote", feePaise: 0, freeAbovePaise: 0 }} deliveryEnabled />);

  it("shows an empty state", () => {
    view();
    expect(screen.getByRole("heading", { name: "Your basket is empty" })).toBeInTheDocument();
  });

  it("calculates line totals and the subtotal, and reacts to quantity changes", async () => {
    const user = userEvent.setup();
    act(() => {
      basketActions.add(line({ quantity: 2 }));
      basketActions.add(line({ productId: "loaf", variantId: null, addOnIds: [], snapshot: { ...line().snapshot, name: "Lemon Drizzle Loaf", unitPricePaise: 42050 } }));
    });
    view();
    const summary = screen.getByRole("complementary", { name: "Order summary" });
    expect(within(summary).getAllByText("₹2,920.50")).toHaveLength(2);

    const increase = screen.getAllByRole("button", { name: "Increase quantity" })[0]!;
    await user.click(increase);
    expect(within(summary).getAllByText("₹4,170.50")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Remove Lemon Drizzle Loaf" }));
    expect(within(summary).getAllByText("₹3,750")).toHaveLength(2);
  });

  it("flags price changes and blocks checkout for unavailable items", async () => {
    act(() => {
      basketActions.add(line({ snapshot: { ...line().snapshot, unitPricePaise: 100000 } }));
      basketActions.add(line({ variantId: "2kg" }));
    });
    view();
    expect(screen.getByText("Price updated from ₹1,000 to ₹1,250 each.")).toBeInTheDocument();
    expect(screen.getByText("Some items can't be ordered right now")).toBeInTheDocument();
    for (const button of screen.getAllByRole("button", { name: "Proceed to checkout" })) expect(button).toBeDisabled();
  });

  it("edits a line's options in a dialog", async () => {
    const user = userEvent.setup();
    act(() => void basketActions.add(line()));
    view();
    await user.click(screen.getByRole("button", { name: "Edit Chocolate Truffle Cake" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("radio", { name: /500 g/ }));
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("500 g")).toBeInTheDocument();
    const summary = screen.getByRole("complementary", { name: "Order summary" });
    expect(within(summary).getAllByText("₹700")).toHaveLength(2);
  });
});

describe("CheckoutForm", () => {
  it("requires all mandatory fields before contacting the server", async () => {
    const user = userEvent.setup();
    act(() => void basketActions.add(line()));
    render(<CheckoutForm products={products} settings={makeSettings()} />);
    await user.click(screen.getByRole("button", { name: "Continue to WhatsApp" }));

    expect(screen.getByText("Please check the highlighted fields.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/WhatsApp number/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/Preferred date/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/Preferred time/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please agree to share your details with the bakery")).toBeInTheDocument();
    expect(submitOrderInquiry).not.toHaveBeenCalled();
  });

  it("asks for an address only when delivery is chosen", async () => {
    const user = userEvent.setup();
    act(() => void basketActions.add(line()));
    render(<CheckoutForm products={products} settings={makeSettings()} />);
    expect(screen.queryByLabelText(/Delivery address/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Delivery/ }));
    expect(screen.getByLabelText(/Delivery address/)).toBeInTheDocument();
  });

  it("submits the basket and shows the WhatsApp hand-off without claiming the order is confirmed", async () => {
    const user = userEvent.setup();
    submitOrderInquiry.mockResolvedValue({
      ok: true,
      data: { reference: "LO-TEST23", message: "Hello", whatsappUrl: "https://wa.me/919000000000?text=Hello", fallbackUrl: "https://api.whatsapp.com/send?phone=919000000000&text=Hello", bakeryNumber: "+919000000000" },
    });
    act(() => void basketActions.add(line({ quantity: 2 })));
    render(<CheckoutForm products={products} settings={makeSettings()} />);

    const dateInput = screen.getByLabelText(/Preferred date/) as HTMLInputElement;
    await user.type(screen.getByLabelText(/Full name/), "Asha");
    await user.type(screen.getByLabelText(/WhatsApp number/), "98765 43210");
    await user.type(dateInput, dateInput.min);
    await user.selectOptions(screen.getByLabelText(/Preferred time/), "Evening");
    await user.click(screen.getByRole("checkbox", { name: /I agree/ }));
    await user.click(screen.getByRole("button", { name: "Continue to WhatsApp" }));

    await waitFor(() => expect(submitOrderInquiry).toHaveBeenCalledTimes(1));
    expect(submitOrderInquiry.mock.calls[0]![0]).toMatchObject({
      items: [{ productId: "truffle", variantId: "1kg", addOnIds: ["candles"], quantity: 2 }],
      customerName: "Asha",
      fulfilment: "pickup",
      timeSlot: "Evening",
      consent: true,
    });
    expect(await screen.findByRole("heading", { name: "Your WhatsApp message is ready" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open WhatsApp/ })).toHaveAttribute("href", "https://wa.me/919000000000?text=Hello");
    expect(screen.getByText(/Status: awaiting confirmation/)).toBeInTheDocument();
    expect(screen.getByText("LO-TEST23")).toBeInTheDocument();
  });

  it("shows server errors next to the form", async () => {
    const user = userEvent.setup();
    submitOrderInquiry.mockResolvedValue({ ok: false, error: "Too many attempts. Please wait a few minutes and try again." });
    act(() => void basketActions.add(line()));
    render(<CheckoutForm products={products} settings={makeSettings()} />);
    const dateInput = screen.getByLabelText(/Preferred date/) as HTMLInputElement;
    await user.type(screen.getByLabelText(/Full name/), "Asha");
    await user.type(screen.getByLabelText(/WhatsApp number/), "9876543210");
    await user.type(dateInput, dateInput.min);
    await user.selectOptions(screen.getByLabelText(/Preferred time/), "Morning");
    await user.click(screen.getByRole("checkbox", { name: /I agree/ }));
    await user.click(screen.getByRole("button", { name: "Continue to WhatsApp" }));
    expect(await screen.findByText("Too many attempts. Please wait a few minutes and try again.")).toBeInTheDocument();
  });

  it("explains when WhatsApp ordering isn't configured", () => {
    act(() => void basketActions.add(line()));
    render(<CheckoutForm products={products} settings={makeSettings({ whatsappNumber: "" })} />);
    expect(screen.getByText("Ordering isn't set up yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue to WhatsApp" })).toBeDisabled();
  });
});

describe("Responsive navigation", () => {
  it("opens the mobile menu as a dialog with every main link", async () => {
    const user = userEvent.setup();
    render(<MobileNav whatsappUrl="https://wa.me/919000000000" />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    for (const name of ["Home", "Menu", "Custom cakes", "How to order", "FAQ", "Basket"]) {
      expect(within(dialog).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(dialog).getByRole("searchbox", { name: "Search the menu" })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
