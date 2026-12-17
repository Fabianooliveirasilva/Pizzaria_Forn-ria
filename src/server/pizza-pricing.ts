/** Regras puras de preço da pizza. Todo valor sai do catálogo do banco, nunca do cliente. */

export const MAX_LINE_QUANTITY = 20;

export type PricingMode = "AVERAGE" | "HIGHEST";

/** Preço em centavos por id de tamanho; tamanho ausente = não vendido nesse tamanho. */
export type PricesBySize = Readonly<Record<string, number>>;

export interface PizzaCatalog {
  sizes: ReadonlyArray<{ id: string; name: string; maxFlavors: number; active: boolean }>;
  flavors: ReadonlyArray<{ id: string; name: string; available: boolean; prices: PricesBySize; groupId?: string }>;
  crusts: ReadonlyArray<{ id: string; name: string; active: boolean; prices: PricesBySize }>;
  doughs: ReadonlyArray<{ id: string; name: string; active: boolean }>;
}

export interface PizzaInput {
  sizeId: string;
  flavorIds: readonly string[];
  doughId: string;
  crustId?: string | null;
  quantity: number;
  notes?: string | null;
}

export class PricingError extends Error {
  constructor(
    public code:
      | "INVALID_SIZE"
      | "INVALID_FLAVOR_COUNT"
      | "DUPLICATE_FLAVOR"
      | "FLAVOR_UNAVAILABLE"
      | "INVALID_CRUST"
      | "INVALID_DOUGH"
      | "PRODUCT_UNAVAILABLE"
      | "INVALID_QUANTITY"
      | "COMBO_UNAVAILABLE"
      | "FLAVOR_NOT_IN_COMBO"
      | "EMPTY_ORDER",
    message: string,
  ) {
    super(message);
  }
}

export function assertQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) {
    throw new PricingError("INVALID_QUANTITY", `A quantidade deve ficar entre 1 e ${MAX_LINE_QUANTITY}.`);
  }
}

export function pricePizza(catalog: PizzaCatalog, input: PizzaInput, mode: PricingMode) {
  assertQuantity(input.quantity);

  const size = catalog.sizes.find((s) => s.id === input.sizeId && s.active);
  if (!size) throw new PricingError("INVALID_SIZE", "Tamanho indisponível.");

  const count = input.flavorIds.length;
  if (count < 1 || count > size.maxFlavors) {
    const limit = size.maxFlavors === 1 ? "1 sabor" : `até ${size.maxFlavors} sabores`;
    throw new PricingError("INVALID_FLAVOR_COUNT", `O tamanho ${size.name} aceita ${limit}.`);
  }
  if (new Set(input.flavorIds).size !== count) {
    throw new PricingError("DUPLICATE_FLAVOR", "Escolha cada sabor uma única vez.");
  }

  const flavors = input.flavorIds.map((id) => {
    const flavor = catalog.flavors.find((f) => f.id === id);
    const priceCents = flavor?.prices[size.id];
    if (!flavor?.available || priceCents === undefined) {
      const name = flavor?.name ?? "Um dos sabores";
      throw new PricingError("FLAVOR_UNAVAILABLE", `${name} não está disponível no tamanho ${size.name}.`);
    }
    return { flavorId: flavor.id, name: flavor.name, priceCents };
  });

  const dough = catalog.doughs.find((d) => d.id === input.doughId && d.active);
  if (!dough) throw new PricingError("INVALID_DOUGH", "Massa indisponível.");

  let crust: { id: string; name: string; priceCents: number } | null = null;
  if (input.crustId) {
    const found = catalog.crusts.find((c) => c.id === input.crustId && c.active);
    const priceCents = found?.prices[size.id];
    if (!found || priceCents === undefined) {
      throw new PricingError("INVALID_CRUST", `Borda indisponível no tamanho ${size.name}.`);
    }
    crust = { id: found.id, name: found.name, priceCents };
  }

  const prices = flavors.map((f) => f.priceCents);
  const flavorCents =
    mode === "HIGHEST" ? Math.max(...prices) : Math.round(prices.reduce((sum, p) => sum + p, 0) / count);
  const unitPriceCents = flavorCents + (crust?.priceCents ?? 0);

  return {
    sizeId: size.id,
    sizeName: size.name,
    doughId: dough.id,
    doughName: dough.name,
    crustId: crust?.id ?? null,
    crustName: crust?.name ?? null,
    crustPriceCents: crust?.priceCents ?? 0,
    flavors,
    unitPriceCents,
    quantity: input.quantity,
    lineTotalCents: unitPriceCents * input.quantity,
    notes: input.notes?.trim() || null,
  };
}
