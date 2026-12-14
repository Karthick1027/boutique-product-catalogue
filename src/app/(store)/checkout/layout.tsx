import { CheckoutFlow } from "@/components/forms/checkout-flow";

export default function CheckoutLayout({ children }: LayoutProps<"/checkout">) {
  return <CheckoutFlow>{children}</CheckoutFlow>;
}
