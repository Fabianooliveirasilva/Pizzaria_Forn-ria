import { formatBRL } from "@/lib/money";

export function Totals({
  subtotalCents,
  discountCents,
  deliveryFeeCents,
  totalCents,
  delivery,
}: {
  subtotalCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  delivery: boolean;
}) {
  const row = "flex justify-between gap-6 py-1";
  return (
    <dl className="tabular-nums">
      <div className={row}>
        <dt>Subtotal</dt>
        <dd>{formatBRL(subtotalCents)}</dd>
      </div>
      {discountCents > 0 && (
        <div className={`${row} text-ouro`}>
          <dt>Desconto</dt>
          <dd>- {formatBRL(discountCents)}</dd>
        </div>
      )}
      {delivery && (
        <div className={row}>
          <dt>Taxa de entrega</dt>
          <dd>{deliveryFeeCents ? formatBRL(deliveryFeeCents) : "Escolha o bairro"}</dd>
        </div>
      )}
      <div className={`${row} mt-2 border-t border-farinha/20 pt-3 text-xl font-semibold`}>
        <dt>Total</dt>
        <dd>{formatBRL(totalCents)}</dd>
      </div>
    </dl>
  );
}
