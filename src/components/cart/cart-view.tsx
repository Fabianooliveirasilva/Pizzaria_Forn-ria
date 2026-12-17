"use client";

import Link from "next/link";
import { formatBRL } from "@/lib/money";
import { useCart } from "./cart-store";
import { ItemDisc } from "./item-disc";
import { Totals } from "./totals";
import { useQuote } from "./use-quote";

export function CartView() {
  const { entries, setQuantity, ready } = useCart();
  const { quote, error, retry } = useQuote(ready && entries.length ? { items: entries.map((e) => e.item) } : null);

  if (!ready) return <p aria-busy="true">Abrindo o carrinho</p>;
  if (entries.length === 0) {
    return (
      <div>
        <p className="text-lg">Seu carrinho está vazio.</p>
        <Link href="/montar" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-farinha px-7 font-semibold text-preto">
          Montar uma pizza
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <ul>
        {entries.map((entry, index) => {
          const line = quote?.items[index];
          const quantity = entry.item.quantity;
          return (
            <li key={entry.id} className="flex gap-4 border-b border-farinha/15 py-5">
              <ItemDisc flavors={entry.discs} />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-2xl italic">{entry.label}</h2>
                {line?.kind === "COMBO" && line.includes.length > 0 && <p>Inclui {line.includes.join(", ")}</p>}
                {(line?.kind === "PIZZA" || line?.kind === "COMBO") && (
                  <p className="text-cinza">
                    Massa {line.doughName.toLowerCase()}
                    {line.crustName && `, borda de ${line.crustName.toLowerCase()}`}
                  </p>
                )}
                {entry.item.kind !== "PRODUCT" && entry.item.notes && <p className="text-cinza">Obs.: {entry.item.notes}</p>}
                {error?.item === index && <p className="font-semibold text-ouro">{error.message} Remova este item para continuar.</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Stepper label={entry.label} quantity={quantity} onChange={(value) => setQuantity(entry.id, value)} />
                  <button type="button" onClick={() => setQuantity(entry.id, 0)} className="min-h-11 cursor-pointer underline underline-offset-4">
                    Remover<span className="sr-only"> {entry.label}</span>
                  </button>
                </div>
              </div>
              <p className="shrink-0 font-semibold tabular-nums">{line ? formatBRL(line.lineTotalCents) : "..."}</p>
            </li>
          );
        })}
      </ul>

      <section aria-label="Resumo do carrinho" className="lg:sticky lg:top-6 lg:self-start">
        {error ? (
          <div role="alert">
            <p className="text-ouro">{error.message}</p>
            <button type="button" onClick={retry} className="mt-2 min-h-11 cursor-pointer underline underline-offset-4">
              Calcular de novo
            </button>
          </div>
        ) : quote ? (
          <>
            <Totals {...quote} delivery={false} />
            <p className="mt-2 text-sm text-cinza">Taxa de entrega e cupom entram no próximo passo.</p>
            <Link href="/checkout" className="mt-6 flex min-h-12 items-center justify-center rounded-full bg-farinha px-7 font-semibold text-preto">
              Finalizar pedido
            </Link>
          </>
        ) : (
          <p aria-busy="true">Calculando o total</p>
        )}
        <Link href="/cardapio" className="mt-3 flex min-h-11 items-center justify-center underline underline-offset-4">
          Adicionar mais itens
        </Link>
      </section>
    </div>
  );
}

function Stepper({ label, quantity, onChange }: { label: string; quantity: number; onChange: (value: number) => void }) {
  const button = "size-11 cursor-pointer text-xl disabled:opacity-35";
  return (
    <div role="group" aria-label={`Quantidade de ${label}`} className="flex items-center rounded-full border border-farinha/30">
      <button type="button" className={button} aria-label="Diminuir" disabled={quantity <= 1} onClick={() => onChange(quantity - 1)}>
        −
      </button>
      <output className="min-w-8 text-center tabular-nums">{quantity}</output>
      <button type="button" className={button} aria-label="Aumentar" disabled={quantity >= 20} onClick={() => onChange(quantity + 1)}>
        +
      </button>
    </div>
  );
}
