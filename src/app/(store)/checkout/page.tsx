import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { PageTitle } from "@/components/layout/page-title";
import { getStore } from "@/server/storefront";

export const metadata: Metadata = { title: "Finalizar pedido", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageTitle>Finalizar pedido</PageTitle>
      <div className="mx-auto max-w-7xl px-5 py-10">
        <Suspense fallback={<p aria-busy="true">Abrindo o pedido</p>}>
          <Content />
        </Suspense>
      </div>
    </>
  );
}

async function Content() {
  const store = await getStore();
  const neighborhoods = store.zones.flatMap((z) => z.neighborhoods).sort((a, b) => a.localeCompare(b, "pt-BR"));
  return (
    <>
      {!store.status.open && (
        <p role="status" className="mb-8 rounded-lg border border-ouro px-4 py-3">
          {store.status.label}. Você pode montar o carrinho, mas o pedido só é aceito com a loja aberta.
        </p>
      )}
      <CheckoutForm neighborhoods={neighborhoods} />
    </>
  );
}
