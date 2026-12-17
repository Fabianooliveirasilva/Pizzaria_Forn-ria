import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { OrderTracker } from "@/components/cart/order-tracker";
import { PageTitle } from "@/components/layout/page-title";
import { paymentSimulationEnabled } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getOrderView } from "@/server/orders";

export const metadata: Metadata = { title: "Seu pedido", robots: { index: false, follow: false } };

type Props = PageProps<"/pedido/[token]">;

export default function OrderPage({ params }: Props) {
  return (
    <>
      <PageTitle>Seu pedido</PageTitle>
      <div className="mx-auto max-w-6xl px-5 py-10">
        <Suspense fallback={<p aria-busy="true">Procurando o pedido</p>}>
          <Content params={params} />
        </Suspense>
      </div>
    </>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  await connection();
  const { token } = await params;
  const order = await getOrderView(prisma(), token);
  if (!order) notFound();
  return <OrderTracker token={token} initial={order} simulation={paymentSimulationEnabled()} />;
}
