"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useCart } from "@/components/cart/cart-store";
import { type Quote, useQuote } from "@/components/cart/use-quote";
import { fitSelection, toggleFlavor } from "@/lib/builder";
import { formatBRL } from "@/lib/money";
import type { Menu } from "@/server/storefront";
import { OptionCard } from "./option-card";
import { type AssemblyRun, PizzaDisc } from "./pizza-disc";

const FRACTIONS = ["", "inteira", "½", "⅓", "¼"];

type BuilderMenu = Pick<Menu, "sizes" | "flavors" | "crusts" | "doughs">;
type Combo = Menu["combos"][number];

export function PizzaBuilder({ menu, initialFlavorId, combo }: { menu: BuilderMenu; initialFlavorId?: string; combo?: Combo }) {
  const { sizes, crusts, doughs } = menu;
  // no combo, só os sabores dos grupos permitidos
  const flavors = combo ? menu.flavors.filter((f) => combo.groupIds.includes(f.groupId)) : menu.flavors;
  const steps = combo ? ["Sabores", "Massa e borda", "Resumo"] : ["Tamanho", "Sabores", "Massa e borda", "Resumo"];
  // fora do combo, abre no terceiro tamanho (o padrão da casa), que já permite meio a meio
  const firstSize = (combo && sizes.find((s) => s.id === combo.sizeId)) || sizes[2] || sizes[0]!;
  const [sizeId, setSizeId] = useState(firstSize.id);
  const [selected, setSelected] = useState(() => fitSelection(initialFlavorId ? [initialFlavorId] : [], firstSize, flavors));
  const [doughId, setDoughId] = useState(doughs[0]!.id);
  const [crustId, setCrustId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState("");
  const [step, setStep] = useState(0);
  const [added, setAdded] = useState(false);
  const [assemble, setAssemble] = useState<AssemblyRun>(null);
  const { add, ready } = useCart();
  const top = useRef<HTMLDivElement>(null);

  const size = sizes.find((s) => s.id === sizeId)!;
  const chosen = selected.map((id) => flavors.find((f) => f.id === id)!);
  const crustAvailable = crusts.some((c) => c.id === crustId && c.prices[size.id] !== undefined);
  const base = {
    sizeId,
    doughId,
    crustId: crustAvailable ? crustId : null,
    flavorIds: selected,
    quantity: 1,
  };
  const item = combo
    ? { kind: "COMBO" as const, comboId: combo.id, doughId, crustId: base.crustId, flavorIds: selected, quantity: 1 }
    : { kind: "PIZZA" as const, ...base };
  const result = useQuote(chosen.length > 0 ? { items: [item] } : null);
  const { loading, retry } = result;
  const error = result.error?.message;
  const line = result.quote?.items[0];
  const quote = line && line.kind !== "PRODUCT" ? { ...line, pricingMode: result.quote!.pricingMode } : undefined;
  const full = selected.length >= size.maxFlavors;
  const price = quote ? formatBRL(quote.unitPriceCents) : loading ? "Calculando" : error ? "Indisponível" : "Escolha um sabor";

  function changeSize(id: string) {
    const next = sizes.find((s) => s.id === id)!;
    const fitted = fitSelection(selected, next, flavors);
    const removed = chosen.filter((f) => !fitted.includes(f.id)).map((f) => f.name);
    setSizeId(id);
    setAdded(false);
    setSelected(fitted);
    setNotice(removed.length ? `${removed.join(" e ")} saiu: não cabe no tamanho ${next.name}.` : "");
  }

  function addToCart() {
    add({
      label: combo
        ? `${combo.name}: ${chosen.map((f) => f.name).join(" e ")}`
        : `Pizza ${size.name.toLowerCase()} de ${chosen.map((f) => f.name).join(" e ")}`,
      discs: chosen.map(({ id, name, imageUrl }) => ({ id, name, imageUrl })),
      item: { ...item, notes: notes.trim() || undefined },
    });
    setAdded(true);
  }

  const addButton = "min-h-12 cursor-pointer rounded-full bg-farinha px-6 font-semibold text-preto disabled:cursor-not-allowed disabled:opacity-45";

  function goTo(next: number) {
    setStep(next);
    top.current?.scrollIntoView({ block: "start" });
  }

  const hidden = (name: string) => (steps[step] === name ? "" : "max-lg:hidden");
  const groups = [...new Set(flavors.map((f) => f.group))];
  const fieldset = "border-t border-farinha/15 pt-6";
  const legend = "float-left mb-4 w-full font-display text-3xl";

  return (
    <div ref={top} className="mx-auto grid max-w-7xl scroll-mt-4 gap-10 px-5 pt-8 pb-32 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pb-16">
      <aside aria-label="Sua pizza" className="lg:sticky lg:top-6 lg:self-start">
        <div className="mx-auto w-full max-w-[min(26rem,calc(100svh-18rem))] min-w-56 rounded-full bg-farinha p-2">
          <PizzaDisc flavors={chosen} sizes="(min-width: 1024px) 26rem, 80vw" priority assemble={assemble} />
        </div>
        <ul className="mt-5 grid justify-center gap-1 text-center">
          {chosen.map((flavor) => (
            <li key={flavor.id} className="font-display text-xl italic">
              {chosen.length === 1 ? `${flavor.name} inteira` : `${FRACTIONS[chosen.length]} ${flavor.name}`}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-center text-3xl font-semibold tabular-nums max-lg:hidden" aria-live="polite">
          {price}
        </p>
      </aside>

      <form className="grid content-start gap-10" onSubmit={(event) => event.preventDefault()}>
        <p className="text-sm text-cinza lg:hidden">
          Passo {step + 1} de {steps.length}: {steps[step]}
        </p>

        {combo ? (
          <section aria-labelledby="combo-titulo" className="rounded-lg border border-ouro/60 p-5">
            <h2 id="combo-titulo" className="font-display text-3xl">
              {combo.name}
            </h2>
            <p className="mt-1 text-cinza">{combo.description}</p>
            <p className="mt-3">
              Pizza {combo.sizeName.toLowerCase()} de até {combo.maxFlavors} {combo.maxFlavors === 1 ? "sabor" : "sabores"} ({combo.groups.join(", ").toLowerCase()})
              {combo.includes.length > 0 && <> + {combo.includes.join(", ")}</>}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{formatBRL(combo.priceCents)}</p>
          </section>
        ) : (
        <fieldset className={`${fieldset} ${hidden("Tamanho")}`}>
          <legend className={legend}>Tamanho</legend>
          <div className="clear-both grid gap-3 sm:grid-cols-2">
            {sizes.map((s) => (
              <OptionCard
                key={s.id}
                type="radio"
                name="size"
                checked={s.id === sizeId}
                onChange={() => changeSize(s.id)}
                title={s.name}
                detail={`${s.diameterCm} cm, ${s.slices} fatias, ${s.maxFlavors === 1 ? "1 sabor" : `até ${s.maxFlavors} sabores`}`}
              />
            ))}
          </div>
        </fieldset>
        )}

        <fieldset className={`${fieldset} ${hidden("Sabores")}`}>
          <legend className={legend}>Sabores</legend>
          <p className="clear-both mb-4 font-semibold" aria-live="polite">
            {selected.length} de {size.maxFlavors} {size.maxFlavors === 1 ? "sabor" : "sabores"}
            {notice && <span className="block font-normal text-ouro">{notice}</span>}
          </p>
          {groups.map((group) => (
            <div key={group} role="group" aria-label={group} className="mb-6">
              <h3 className="mb-2 text-cinza">{group}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {flavors
                  .filter((f) => f.group === group)
                  .map((flavor) => {
                    const cents = flavor.prices[size.id];
                    const sold = flavor.available && cents !== undefined;
                    const checked = selected.includes(flavor.id);
                    return (
                      <OptionCard
                        key={flavor.id}
                        type={size.maxFlavors === 1 ? "radio" : "checkbox"}
                        name="flavor"
                        checked={checked}
                        disabled={!sold || (!checked && full && size.maxFlavors > 1)}
                        onChange={() => {
                          setNotice("");
                          setAdded(false);
                          const next = toggleFlavor(selected, flavor.id, size.maxFlavors);
                          // o sabor que entrou é montado na frente de quem escolheu
                          if (next.includes(flavor.id) && !selected.includes(flavor.id)) {
                            setAssemble((run) => ({ id: flavor.id, run: (run?.run ?? 0) + 1 }));
                          }
                          setSelected(next);
                        }}
                        title={flavor.name}
                        detail={flavor.ingredients}
                        aside={sold ? formatBRL(cents) : "Indisponível"}
                      />
                    );
                  })}
              </div>
            </div>
          ))}
        </fieldset>

        <div className={`grid gap-10 ${hidden("Massa e borda")}`}>
          <fieldset className={fieldset}>
            <legend className={legend}>Massa</legend>
            <div className="clear-both grid gap-3 sm:grid-cols-2">
              {doughs.map((d) => (
                <OptionCard key={d.id} type="radio" name="dough" checked={d.id === doughId} onChange={() => setDoughId(d.id)} title={d.name} />
              ))}
            </div>
          </fieldset>
          <fieldset className={fieldset}>
            <legend className={legend}>Borda</legend>
            <div className="clear-both grid gap-3 sm:grid-cols-2">
              <OptionCard type="radio" name="crust" checked={!crustAvailable} onChange={() => setCrustId(null)} title="Sem borda recheada" />
              {crusts
                .filter((c) => c.prices[size.id] !== undefined)
                .map((c) => (
                  <OptionCard
                    key={c.id}
                    type="radio"
                    name="crust"
                    checked={c.id === crustId}
                    onChange={() => setCrustId(c.id)}
                    title={c.name}
                    aside={`+ ${formatBRL(c.prices[size.id]!)}`}
                  />
                ))}
            </div>
          </fieldset>
        </div>

        <section aria-labelledby="resumo" className={`${fieldset} ${hidden("Resumo")}`}>
          <h2 id="resumo" className="mb-4 font-display text-3xl">
            Resumo
          </h2>
          <label htmlFor="notes" className="mb-2 block font-semibold">
            Observação (opcional)
          </label>
          <textarea
            id="notes"
            value={notes}
            maxLength={140}
            rows={2}
            onChange={(event) => setNotes(event.target.value)}
            className="w-full max-w-lg rounded-lg border border-farinha/30 bg-transparent p-3"
          />
          {error ? (
            <div role="alert" className="mt-4">
              <p className="text-ouro">{error}</p>
              <button type="button" onClick={retry} className="mt-2 min-h-11 cursor-pointer underline underline-offset-4">
                Calcular de novo
              </button>
            </div>
          ) : (
            <Breakdown quote={quote} sizeName={size.name} empty={chosen.length === 0} combo={combo} />
          )}
          <button type="button" onClick={addToCart} disabled={!quote || !ready} className={`${addButton} mt-4 max-lg:hidden`}>
            Adicionar ao carrinho
          </button>
          <p role="status" className="mt-3">
            {added && (
              <>
                Pizza no carrinho.{" "}
                <Link href="/carrinho" className="font-semibold underline underline-offset-4">
                  Ver carrinho
                </Link>
              </>
            )}
          </p>
        </section>
      </form>

      {/* barra fixa do celular: disco, preço e navegação entre os passos */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-3 border-t border-farinha/20 bg-preto px-4 py-3 lg:hidden">
        <div aria-hidden className="w-14 shrink-0">
          <PizzaDisc flavors={chosen} sizes="3.5rem" />
        </div>
        <p className="min-w-0 flex-1 font-semibold tabular-nums" aria-live="polite">
          {price}
        </p>
        {step > 0 && (
          <button type="button" onClick={() => goTo(step - 1)} className="min-h-11 cursor-pointer rounded-full border border-farinha/40 px-4">
            Voltar
          </button>
        )}
        {step === steps.length - 1 ? (
          <button type="button" onClick={addToCart} disabled={!quote || !ready} className={addButton}>
            Adicionar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => goTo(step + 1)}
            disabled={steps[step] === "Sabores" && chosen.length === 0}
            className="min-h-11 cursor-pointer rounded-full bg-farinha px-5 font-semibold text-preto disabled:cursor-not-allowed disabled:opacity-45"
          >
            Próximo
          </button>
        )}
      </div>
    </div>
  );
}

/** Explica a conta com os valores que o servidor devolveu. */
type PizzaQuote = Extract<Quote["items"][number], { kind: "PIZZA" | "COMBO" }> & Pick<Quote, "pricingMode">;

function Breakdown({ quote, sizeName, empty, combo }: { quote?: PizzaQuote; sizeName: string; empty: boolean; combo?: Combo }) {
  if (empty) return <p className="mt-4 text-cinza">Escolha ao menos um sabor para ver o preço.</p>;
  if (!quote) return <p className="mt-4 text-cinza">Calculando o preço</p>;

  const flavorCents = quote.unitPriceCents - quote.crustPriceCents;
  const many = quote.flavors.length > 1;
  const label = combo
    ? `${combo.name}: ${quote.flavors.map((f) => f.name).join(", ")}${combo.includes.length ? ` + ${combo.includes.join(", ")}` : ""}`
    : !many
    ? `Pizza ${sizeName.toLowerCase()} de ${quote.flavors[0]!.name}`
    : quote.pricingMode === "AVERAGE"
      ? `Média dos ${quote.flavors.length} sabores`
      : "Preço do sabor mais caro";

  return (
    <dl className="mt-6 max-w-lg tabular-nums">
      <div className="flex justify-between gap-6 border-b border-farinha/15 py-2">
        <dt>
          {label}
          {many && !combo && <span className="block text-sm text-cinza">{quote.flavors.map((f) => `${f.name} ${formatBRL(f.priceCents)}`).join(", ")}</span>}
        </dt>
        <dd>{formatBRL(flavorCents)}</dd>
      </div>
      {quote.crustName && (
        <div className="flex justify-between gap-6 border-b border-farinha/15 py-2">
          <dt>Borda de {quote.crustName.toLowerCase()}</dt>
          <dd>{formatBRL(quote.crustPriceCents)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-6 py-3 text-xl font-semibold">
        <dt>Total</dt>
        <dd>{formatBRL(quote.unitPriceCents)}</dd>
      </div>
    </dl>
  );
}
