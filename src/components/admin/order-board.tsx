"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/money";
import { canTransition, nextStatus, statusLabel } from "@/lib/order-status";
import type { AdminOrder } from "@/server/admin";
import { paymentLabel } from "@/components/cart/payment-panel";
import { adminButton, adminFetch, adminPrimary } from "./api";

const time = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export function OrderBoard({ active, finished }: { active: AdminOrder[]; finished: AdminOrder[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  // fila sempre atualizada sem recarregar a página
  useEffect(() => {
    const timer = setInterval(() => !document.hidden && router.refresh(), 15_000);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <>
      <p role="status" className="mb-3 text-ouro">
        {message}
      </p>
      <h2 className="mb-3 text-lg font-semibold">Em andamento ({active.length})</h2>
      {active.length === 0 && <p className="text-cinza">Nenhum pedido na fila.</p>}
      <ul className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {active.map((order) => (
          <OrderCard key={order.id} order={order} onChange={(text) => { setMessage(text); router.refresh(); }} />
        ))}
      </ul>
      <h2 className="mt-10 mb-3 text-lg font-semibold">Finalizados recentemente</h2>
      <ul>
        {finished.map((order) => (
          <li key={order.id} className="flex flex-wrap justify-between gap-3 border-b border-farinha/15 py-2 text-sm">
            <span>
              Pedido {order.number}, {order.customerName}
            </span>
            <span>{statusLabel(order.status, order.fulfillment)}</span>
            <span className="tabular-nums">{formatBRL(order.totalCents)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function OrderCard({ order, onChange }: { order: AdminOrder; onChange: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const online = order.paymentMethod === "PIX" || order.paymentMethod === "CARD_ONLINE";
  const unpaid = online && order.paymentStatus !== "PAID";
  const next = unpaid ? null : nextStatus(order.status, order.fulfillment);

  async function move(to: AdminOrder["status"]) {
    setBusy(true);
    const result = await adminFetch(`/api/admin/orders/${order.id}`, "PATCH", { from: order.status, to });
    setBusy(false);
    setConfirming(false);
    onChange(result.ok ? "" : result.message);
  }

  return (
    <li aria-label={`Pedido ${order.number}`} className="flex flex-col rounded-lg border border-farinha/25 p-4">
      <div className="flex justify-between gap-3">
        <h3 className="text-2xl font-semibold tabular-nums">Pedido {order.number}</h3>
        <span className="h-fit rounded-full bg-farinha px-3 py-1 text-sm font-semibold text-preto">{statusLabel(order.status, order.fulfillment)}</span>
      </div>
      <p className="text-sm text-cinza">
        {time.format(new Date(order.createdAt))}, {order.fulfillment === "DELIVERY" ? "entrega" : "retirada"}
      </p>
      <p className="mt-2">
        {order.customerName}, <a href={`tel:${order.customerPhone}`} className="underline">{order.customerPhone}</a>
      </p>
      {order.address && <p className="text-sm">{order.address}</p>}
      <ul className="my-3 grid gap-2 border-y border-farinha/15 py-3">
        {order.items.map((item, index) => (
          <li key={index}>
            <p className="font-semibold">
              {item.quantity}× {item.name}
            </p>
            {item.flavors.length > 0 && <p className="text-sm">{item.flavors.join(", ")}</p>}
            {item.includes.length > 0 && <p className="text-sm">Inclui {item.includes.join(", ")}</p>}
            {item.doughName && (
              <p className="text-sm text-cinza">
                Massa {item.doughName.toLowerCase()}
                {item.crustName && `, borda de ${item.crustName.toLowerCase()}`}
              </p>
            )}
            {item.notes && <p className="text-sm text-ouro">Obs.: {item.notes}</p>}
          </li>
        ))}
      </ul>
      <p className="mb-3 font-semibold tabular-nums">
        {formatBRL(order.totalCents)}, {paymentLabel[order.paymentMethod].toLowerCase()}
        {order.changeForCents ? `, troco para ${formatBRL(order.changeForCents)}` : ""}
      </p>
      {unpaid && <p className="mb-3 font-semibold text-ouro">Aguardando o pagamento online</p>}
      <div className="mt-auto flex flex-wrap gap-2">
        {next && (
          <button type="button" disabled={busy} className={adminPrimary} onClick={() => move(next)}>
            Marcar: {statusLabel(next, order.fulfillment)}
          </button>
        )}
        {canTransition(order.status, "CANCELED", order.fulfillment) && (
          <button type="button" disabled={busy} className={adminButton} onClick={() => (confirming ? move("CANCELED") : setConfirming(true))}>
            {confirming ? "Confirmar cancelamento" : "Cancelar"}
          </button>
        )}
      </div>
    </li>
  );
}
