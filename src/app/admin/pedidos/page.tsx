import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { OrderBoard } from "@/components/admin/order-board";
import { prisma } from "@/lib/prisma";
import { listAdminOrders } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Pedidos" };

export default function OrdersPage() {
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">Pedidos</h1>
      <Suspense fallback={<p aria-busy="true">Carregando a fila</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireAdmin("/admin/pedidos");
  await connection();
  return <OrderBoard {...await listAdminOrders(prisma())} />;
}
