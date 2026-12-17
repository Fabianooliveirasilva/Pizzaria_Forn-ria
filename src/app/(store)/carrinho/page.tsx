import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { PageTitle } from "@/components/layout/page-title";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <PageTitle>Carrinho</PageTitle>
      <div className="mx-auto max-w-7xl px-5 py-10">
        <CartView />
      </div>
    </>
  );
}
