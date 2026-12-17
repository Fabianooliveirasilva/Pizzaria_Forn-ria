import { connection } from "next/server";
import { Suspense } from "react";
import { formatBRL } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { dashboard } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export default function AdminHome() {
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">Resumo</h1>
      <Suspense fallback={<p aria-busy="true">Calculando</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireAdmin("/admin");
  await connection();
  const data = await dashboard(prisma(), new Date());
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
        {[
          ["Pedidos hoje", String(data.orders)],
          ["Vendas hoje", formatBRL(data.revenueCents)],
          ["Valor médio", formatBRL(data.averageCents)],
          ["Na fila agora", String(data.open)],
        ].map(([label, value]) => (
          <div key={label} className="border-t border-farinha/30 pt-3">
            <dt className="text-cinza">{label}</dt>
            <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-10 mb-3 text-lg font-semibold">Sabores mais pedidos em 30 dias</h2>
      {data.topFlavors.length === 0 ? (
        <p className="text-cinza">Ainda sem pedidos no período.</p>
      ) : (
        <ol className="max-w-md">
          {data.topFlavors.map((flavor) => (
            <li key={flavor.name} className="flex justify-between border-b border-farinha/15 py-2">
              <span>{flavor.name}</span>
              <span className="tabular-nums">{flavor.count}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
