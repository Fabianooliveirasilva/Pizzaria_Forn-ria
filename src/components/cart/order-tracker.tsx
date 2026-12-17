"use client";

import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/money";
import { orderSteps } from "@/lib/order-status";
import type { OrderView } from "@/server/orders";
import { ItemDisc } from "./item-disc";
import { paymentLabel, PaymentPanel } from "./payment-panel";
import { Totals } from "./totals";

const FINISHED = ["DELIVERED", "CANCELED"];

const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export function OrderTracker({ token, initial, simulation }: { token: string; initial: OrderView; simulation: boolean }) {
  const [order, setOrder] = useState(initial);
  const [problem, setProblem] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [paying, setPaying] = useState(false);
  const url = `/api/orders/track/${encodeURIComponent(token)}`;
  const finished = FINISHED.includes(order.status);

  useEffect(() => {
    if (finished) return;
    // consulta periódica: suficiente para um pedido, sem conexão aberta
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const response = await fetch(url).catch(() => null);
      if (response?.ok) setOrder(await response.json());
    }, 15_000);
    return () => clearInterval(timer);
  }, [url, finished]);

  async function cancel() {
    setProblem("");
    const response = await fetch(`${url}/cancel`, { method: "POST" }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (response?.ok) setOrder(data);
    else setProblem(data?.error?.message ?? "Não foi possível cancelar. Tente de novo.");
    setConfirming(false);
  }

  async function pay(result: "approved" | "rejected") {
    setProblem("");
    setPaying(true);
    const response = await fetch(`${url}/simulate-payment`, {
      method: "POST",
      body: JSON.stringify({ result }),
      headers: { "Content-Type": "application/json" },
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (response?.ok) setOrder(data);
    else setProblem(data?.error?.message ?? "Não foi possível concluir. Tente de novo.");
    setPaying(false);
  }

  const online = order.paymentMethod === "PIX" || order.paymentMethod === "CARD_ONLINE";
  const awaiting = online && order.status !== "CANCELED" && (order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED");
  const steps = orderSteps(order.fulfillment);
  const current = steps.findIndex(([status]) => status === order.status);
  const headline = order.status === "CANCELED" ? "Pedido cancelado" : steps[current]![1];

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <div>
        <p className="text-cinza">
          {order.firstName}, seu pedido número {order.number}
        </p>
        <h2 className="mt-1 font-display text-4xl italic" aria-live="polite">
          {headline}
        </h2>
        {awaiting && simulation && (
          <div className="mt-6">
            <PaymentPanel
              method={order.paymentMethod as "PIX" | "CARD_ONLINE"}
              failed={order.paymentStatus === "FAILED"}
              totalCents={order.totalCents}
              busy={paying}
              onSimulate={pay}
            />
          </div>
        )}
        {online && !awaiting && (
          <p role="status" className="mt-4 font-semibold text-ouro">
            {order.paymentStatus === "PAID" ? "Pagamento aprovado (simulado)." : order.paymentStatus === "REFUNDED" ? "Pagamento estornado (simulado)." : ""}
          </p>
        )}
        {order.status !== "CANCELED" && (
          <ol className="mt-8">
            {steps.map(([status, label], index) => {
              const done = index <= current;
              const event = order.events.find((e) => e.status === status);
              return (
                <li key={status} aria-current={index === current ? "step" : undefined} className="flex gap-4 pb-6 last:pb-0">
                  <span
                    aria-hidden
                    className={`grid size-8 shrink-0 place-items-center rounded-full border text-sm ${done ? "border-ouro bg-ouro text-preto" : "border-farinha/30 text-cinza"}`}
                  >
                    {index + 1}
                  </span>
                  <span className={done ? "font-semibold" : "text-cinza"}>
                    {label}
                    {event && <span className="block text-sm font-normal text-cinza">{time.format(new Date(event.at))}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-8 text-sm text-cinza">Guarde o endereço desta página para acompanhar o pedido.</p>

        {order.status === "RECEIVED" && order.paymentStatus !== "PAID" &&
          (confirming ? (
            <div role="group" aria-label="Confirmar cancelamento" className="mt-4 flex flex-wrap items-center gap-3">
              <span>Cancelar este pedido?</span>
              <button type="button" onClick={cancel} className="min-h-11 cursor-pointer rounded-full bg-pomodoro px-5 font-semibold">
                Sim, cancelar
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="min-h-11 cursor-pointer underline underline-offset-4">
                Manter pedido
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="mt-4 min-h-11 cursor-pointer underline underline-offset-4">
              Cancelar pedido
            </button>
          ))}
        {problem && (
          <p role="alert" className="mt-3 text-ouro">
            {problem}
          </p>
        )}
      </div>

      <section aria-label="Itens do pedido">
        <ul>
          {order.items.map((item, index) => (
            <li key={index} className="flex gap-4 border-b border-farinha/15 py-4">
              <ItemDisc flavors={item.flavors.map((f, i) => ({ id: `${index}-${i}`, ...f }))} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {item.quantity}× {item.name}
                </p>
                {item.flavors.length > 0 && <p>{item.flavors.map((f) => f.name).join(", ")}</p>}
                {item.includes.length > 0 && <p>Inclui {item.includes.join(", ")}</p>}
                {item.doughName && (
                  <p className="text-cinza">
                    Massa {item.doughName.toLowerCase()}
                    {item.crustName && `, borda de ${item.crustName.toLowerCase()}`}
                  </p>
                )}
                {item.notes && <p className="text-cinza">Obs.: {item.notes}</p>}
              </div>
              <p className="tabular-nums">{formatBRL(item.lineTotalCents)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <Totals {...order} delivery={order.fulfillment === "DELIVERY"} />
        </div>
        <p className="mt-3 text-cinza">
          {paymentLabel[order.paymentMethod]}
          {online ? ", pelo site (simulado)" : order.fulfillment === "DELIVERY" ? " na entrega" : " na retirada"}
          {order.changeForCents ? `, troco para ${formatBRL(order.changeForCents)}` : ""}.
        </p>
      </section>
    </div>
  );
}
