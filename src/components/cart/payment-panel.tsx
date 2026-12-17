import { formatBRL } from "@/lib/money";

/** Sem QR Code e sem campos de cartão de propósito: nada aqui pode ser confundido com cobrança real. */
export function PaymentPanel({
  method,
  failed,
  totalCents,
  busy,
  onSimulate,
}: {
  method: "PIX" | "CARD_ONLINE";
  failed: boolean;
  totalCents: number;
  busy: boolean;
  onSimulate: (result: "approved" | "rejected") => void;
}) {
  return (
    <section aria-labelledby="pagamento-titulo" className="mb-8 rounded-lg border-2 border-dashed border-ouro p-5">
      <h3 id="pagamento-titulo" className="font-display text-2xl">
        {method === "PIX" ? "Pix simulado" : "Cartão online simulado"}, {formatBRL(totalCents)}
      </h3>
      <p className="mt-2 text-cinza">
        Este é um projeto de portfólio: nenhum valor é cobrado e nenhum dado de cartão ou banco é pedido. Escolha o resultado que o
        provedor de pagamento deve devolver.
      </p>
      {failed && (
        <p role="alert" className="mt-3 font-semibold text-ouro">
          Pagamento recusado. Você pode tentar de novo ou cancelar o pedido.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => onSimulate("approved")} className="min-h-11 cursor-pointer rounded-full bg-farinha px-5 font-semibold text-preto disabled:opacity-45">
          Simular pagamento aprovado
        </button>
        <button type="button" disabled={busy} onClick={() => onSimulate("rejected")} className="min-h-11 cursor-pointer rounded-full border border-farinha/40 px-5 font-semibold disabled:opacity-45">
          Simular recusa
        </button>
      </div>
    </section>
  );
}

export const paymentLabel = { PIX: "Pix", CARD_ONLINE: "Cartão online", CARD_ON_DELIVERY: "Cartão", CASH: "Dinheiro" } as const;
