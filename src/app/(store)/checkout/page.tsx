import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { PageTitle } from "@/components/layout/page-title";
import { paymentSimulationEnabled } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { listAddresses } from "@/server/addresses";
import { getSession } from "@/server/session";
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
  const [store, session] = await Promise.all([getStore(), getSession()]);
  const account = session && {
    name: session.user.name,
    phone: session.user.phone ?? "",
    addresses: await listAddresses(prisma(), session.user.id),
  };
  const neighborhoods = store.zones.flatMap((z) => z.neighborhoods).sort((a, b) => a.localeCompare(b, "pt-BR"));
  return (
    <>
      {!store.status.open && (
        <p role="status" className="mb-8 rounded-lg border border-ouro px-4 py-3">
          {store.status.label}. Você pode montar o carrinho, mas o pedido só é aceito com a loja aberta.
        </p>
      )}
      {!account && (
        <p className="mb-8">
          <Link href="/entrar?next=/checkout" className="underline underline-offset-4">
            Entre na sua conta
          </Link>{" "}
          para usar um endereço salvo e guardar o pedido no histórico. Também dá para pedir sem conta.
        </p>
      )}
      <CheckoutForm neighborhoods={neighborhoods} account={account} online={paymentSimulationEnabled()} />
    </>
  );
}
