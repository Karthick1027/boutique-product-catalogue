"use client";

import { ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useBasket } from "@/lib/cart/store";

export function BasketButton() {
  const { itemCount, hydrated } = useBasket();
  const count = hydrated ? itemCount : 0;
  return (
    <Link
      href="/cart"
      className="relative inline-flex size-11 items-center justify-center rounded-full text-espresso transition-colors hover:bg-sage-50"
      aria-label={count > 0 ? `Basket, ${count} ${count === 1 ? "item" : "items"}` : "Basket, empty"}
    >
      <ShoppingBasket className="size-5.5" aria-hidden="true" />
      {count > 0 && (
        <span
          className="absolute right-0.5 top-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-terracotta-deep px-1 text-[0.7rem] font-semibold leading-5 text-white"
          aria-hidden="true"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
