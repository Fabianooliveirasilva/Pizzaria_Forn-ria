import type { ComboRow, pizzaCatalogQuery } from "./catalog-query";
import type { ComboRule } from "./combo-pricing";
import type { PizzaCatalog, PricesBySize } from "./pizza-pricing";

type Rows = Awaited<ReturnType<typeof pizzaCatalogQuery>>;

const bySize = (prices: ReadonlyArray<{ sizeId: string; priceCents: number }>): PricesBySize =>
  Object.fromEntries(prices.map((p) => [p.sizeId, p.priceCents]));

/** Converte as linhas do banco para o formato das regras de preço. */
export function toPizzaCatalog({ sizes, flavors, crusts, doughs }: Rows): PizzaCatalog {
  return {
    sizes: sizes.map(({ id, name, maxFlavors, active }) => ({ id, name, maxFlavors, active })),
    flavors: flavors.map((f) => ({ id: f.id, name: f.name, available: f.isAvailable, groupId: f.groupId, prices: bySize(f.prices) })),
    crusts: crusts.map((c) => ({ id: c.id, name: c.name, active: c.active, prices: bySize(c.prices) })),
    doughs: doughs.map(({ id, name, active }) => ({ id, name, active })),
  };
}

export function toComboRule(row: ComboRow): ComboRule {
  return {
    id: row.id,
    name: row.name,
    active: row.active,
    days: row.days,
    sizeId: row.sizeId,
    groupIds: row.groups.map((g) => g.groupId),
    priceCents: row.priceCents,
    items: row.items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      available: i.product.isAvailable && !i.product.deletedAt && i.product.category.active,
    })),
  };
}
