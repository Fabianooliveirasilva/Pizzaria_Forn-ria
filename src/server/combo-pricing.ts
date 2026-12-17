/** Combo: uma pizza do tamanho definido + itens inclusos, por um preço fechado. */
import { localNow } from "./hours";
import { assertQuantity, type PizzaCatalog, pricePizza, PricingError } from "./pizza-pricing";

export interface ComboRule {
  id: string;
  name: string;
  active: boolean;
  /** Dias da semana (0 = domingo) em que vale; vazio = todos os dias. */
  days: readonly number[];
  sizeId: string;
  groupIds: readonly string[];
  priceCents: number;
  items: ReadonlyArray<{ name: string; quantity: number; available: boolean }>;
}

export interface ComboInput {
  comboId: string;
  flavorIds: readonly string[];
  doughId: string;
  crustId?: string | null;
  quantity: number;
  notes?: string | null;
}

export const comboAvailableOn = (combo: Pick<ComboRule, "active" | "days">, now: Date) =>
  combo.active && (combo.days.length === 0 || combo.days.includes(localNow(now).day));

export function priceCombo(catalog: PizzaCatalog, combo: ComboRule, input: ComboInput, now: Date) {
  assertQuantity(input.quantity);
  if (!comboAvailableOn(combo, now) || combo.items.some((item) => !item.available)) {
    throw new PricingError("COMBO_UNAVAILABLE", `${combo.name} não está disponível hoje.`);
  }
  // as regras da pizza (tamanho, limite, disponibilidade, borda) são as mesmas de sempre
  const pizza = pricePizza(catalog, { ...input, sizeId: combo.sizeId, quantity: 1 }, "AVERAGE");
  const outside = input.flavorIds.map((id) => catalog.flavors.find((f) => f.id === id)!).find((f) => !combo.groupIds.includes(f.groupId ?? ""));
  if (outside) throw new PricingError("FLAVOR_NOT_IN_COMBO", `${outside.name} não faz parte do ${combo.name}.`);

  const unitPriceCents = combo.priceCents + pizza.crustPriceCents;
  return {
    ...pizza,
    comboId: combo.id,
    name: combo.name,
    includes: combo.items.map((item) => `${item.quantity}× ${item.name}`),
    unitPriceCents,
    quantity: input.quantity,
    lineTotalCents: unitPriceCents * input.quantity,
  };
}
