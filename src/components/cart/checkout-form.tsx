"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { OptionCard } from "@/components/builder/option-card";
import { formatBRL, parseBRL } from "@/lib/money";
import { type CheckoutForm as Values, checkoutForm } from "@/schemas/order";
import { useCart, useCartStore } from "./cart-store";
import { Field } from "./field";
import { ItemDisc } from "./item-disc";
import { Totals } from "./totals";
import { useQuote } from "./use-quote";
import type { SavedAddress } from "@/server/addresses";

type Account = { name: string; phone: string; addresses: SavedAddress[] };

export function CheckoutForm({ neighborhoods, account, online }: { neighborhoods: string[]; account: Account | null; online: boolean }) {
  const router = useRouter();
  const { entries, ready } = useCart();
  const [couponDraft, setCouponDraft] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(checkoutForm),
    defaultValues: {
      customerName: account?.name ?? "",
      customerPhone: account?.phone ?? "",
      fulfillment: "DELIVERY",
      neighborhood: "",
      street: "",
      addressNumber: "",
      complement: "",
      reference: "",
      paymentMethod: "CARD_ON_DELIVERY",
      changeFor: "",
    },
  });
  const [fulfillment, neighborhood, paymentMethod] = useWatch({ control, name: ["fulfillment", "neighborhood", "paymentMethod"] });
  const delivery = fulfillment === "DELIVERY";
  const request =
    ready && entries.length
      ? {
          items: entries.map((e) => e.item),
          fulfillment,
          neighborhood: delivery && neighborhood ? neighborhood : undefined,
          couponCode: couponCode || undefined,
        }
      : null;
  const { quote, error: quoteError, retry } = useQuote(request);

  if (sent) return <p aria-busy="true">Abrindo o acompanhamento do pedido</p>;
  if (!ready) return <p aria-busy="true">Abrindo o pedido</p>;
  if (!request) {
    return (
      <p>
        Seu carrinho está vazio.{" "}
        <Link href="/cardapio" className="underline">
          Ver cardápio
        </Link>
      </p>
    );
  }

  function applyAddress(id: string) {
    const saved = account?.addresses.find((a) => a.id === id);
    if (!saved) return;
    // um bairro que deixou de ser atendido não é preenchido
    setValue("neighborhood", neighborhoods.includes(saved.neighborhood) ? saved.neighborhood : "");
    setValue("street", saved.street);
    setValue("addressNumber", saved.number);
    setValue("complement", saved.complement ?? "");
    setValue("reference", saved.reference ?? "");
  }

  async function submit(values: Values) {
    if (!quote || !request) return;
    setProblem("");
    const { changeFor, ...fields } = values;
    const body = {
      ...request,
      ...fields,
      neighborhood: request.neighborhood,
      changeForCents: values.paymentMethod === "CASH" ? parseBRL(changeFor) : undefined,
      expectedTotalCents: quote.totalCents,
    };
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (!response.ok) {
        setProblem(data.error.message);
        if (data.error.code === "PRICE_CHANGED") retry();
        return;
      }
      setSent(true);
      useCartStore.getState().clear();
      router.push(`/pedido/${data.token}`);
    } catch {
      setProblem("Não foi possível enviar o pedido. Verifique a conexão e tente de novo.");
    }
  }

  const blocked = !quote || quote.belowMinimum || (delivery && !neighborhood);

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <div className="grid content-start gap-8">
        <fieldset>
          <legend className="mb-3 font-display text-3xl">Como você quer receber</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <OptionCard type="radio" value="DELIVERY" title="Entrega" {...register("fulfillment")} />
            <OptionCard type="radio" value="PICKUP" title="Retirada" detail="Sem taxa e sem mínimo" {...register("fulfillment")} />
          </div>
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="mb-3 font-display text-3xl">Seus dados</legend>
          <Field label="Nome" error={errors.customerName?.message}>
            {(p) => <input {...p} {...register("customerName")} autoComplete="name" />}
          </Field>
          <Field label="Telefone com DDD" error={errors.customerPhone?.message}>
            {(p) => <input {...p} {...register("customerPhone")} type="tel" inputMode="tel" autoComplete="tel" />}
          </Field>
        </fieldset>

        {delivery && (
          <fieldset className="grid gap-4">
            <legend className="mb-3 font-display text-3xl">Endereço</legend>
            {account && account.addresses.length > 0 && (
              <Field label="Endereço salvo">
                {(p) => (
                  <select {...p} defaultValue="" onChange={(e) => applyAddress(e.target.value)}>
                    <option value="">Digitar outro</option>
                    {account.addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            )}
            <Field label="Bairro" error={errors.neighborhood?.message}>
              {(p) => (
                <select {...p} {...register("neighborhood")}>
                  <option value="">Escolha o bairro</option>
                  {neighborhoods.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Rua" error={errors.street?.message}>
              {(p) => <input {...p} {...register("street")} autoComplete="address-line1" />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Número" error={errors.addressNumber?.message}>
                {(p) => <input {...p} {...register("addressNumber")} />}
              </Field>
              <Field label="Complemento (opcional)">{(p) => <input {...p} {...register("complement")} />}</Field>
            </div>
            <Field label="Ponto de referência (opcional)">{(p) => <input {...p} {...register("reference")} />}</Field>
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-3 font-display text-3xl">Pagamento</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {online && (
              <>
                <OptionCard type="radio" value="PIX" title="Pix pelo site" detail="Simulado, nada é cobrado" {...register("paymentMethod")} />
                <OptionCard type="radio" value="CARD_ONLINE" title="Cartão pelo site" detail="Simulado, sem dados de cartão" {...register("paymentMethod")} />
              </>
            )}
            <OptionCard type="radio" value="CARD_ON_DELIVERY" title={`Cartão na ${delivery ? "entrega" : "retirada"}`} {...register("paymentMethod")} />
            <OptionCard type="radio" value="CASH" title={`Dinheiro na ${delivery ? "entrega" : "retirada"}`} {...register("paymentMethod")} />
          </div>
          {paymentMethod === "CASH" && (
            <div className="mt-4 max-w-xs">
              <Field label="Troco para quanto? (opcional)" error={errors.changeFor?.message}>
                {(p) => <input {...p} {...register("changeFor")} inputMode="decimal" />}
              </Field>
            </div>
          )}
        </fieldset>
      </div>

      <section aria-label="Resumo do pedido" className="lg:sticky lg:top-6 lg:self-start">
        <ul className="mb-6 grid gap-3">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3">
              <ItemDisc flavors={entry.discs} />
              <span>
                {entry.item.quantity}× {entry.label}
              </span>
            </li>
          ))}
        </ul>

        <Field label="Cupom" error={quote?.coupon && !quote.coupon.ok ? quote.coupon.message : undefined}>
          {(p) => (
            <div className="flex gap-2">
              <input
                {...p}
                value={couponDraft}
                maxLength={30}
                autoCapitalize="characters"
                onChange={(e) => setCouponDraft(e.target.value)}
                onKeyDown={(e) => {
                  // Enter aplica o cupom em vez de enviar o pedido
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setCouponCode(couponDraft.trim());
                  }
                }}
              />
              <button type="button" onClick={() => setCouponCode(couponDraft.trim())} className="min-h-12 cursor-pointer rounded-lg border border-farinha/40 px-4">
                Aplicar
              </button>
            </div>
          )}
        </Field>
        {quote?.coupon?.ok && (
          <p role="status" className="mt-1 text-sm text-ouro">
            Cupom {quote.coupon.code} aplicado.
          </p>
        )}

        <div className="mt-6" aria-live="polite">
          {quoteError ? (
            <p role="alert" className="text-ouro">
              {quoteError.message}{" "}
              <Link href="/carrinho" className="underline">
                Revisar o carrinho
              </Link>
            </p>
          ) : quote ? (
            <Totals {...quote} delivery={delivery} />
          ) : (
            <p>Calculando o total</p>
          )}
        </div>
        {quote?.belowMinimum && <p className="mt-3 text-ouro">O mínimo para entrega é {formatBRL(quote.minOrderCents)}.</p>}
        {problem && (
          <p role="alert" className="mt-3 text-ouro">
            {problem}
          </p>
        )}
        <button
          type="submit"
          disabled={blocked || isSubmitting}
          className="mt-6 min-h-13 w-full cursor-pointer rounded-full bg-farinha px-7 font-semibold text-preto disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isSubmitting ? "Enviando" : "Confirmar pedido"}
        </button>
        <p className="mt-3 text-sm text-cinza">Projeto de portfólio: nada é entregue nem cobrado.</p>
      </section>
    </form>
  );
}
