import type { pizzaCatalogQuery } from "./catalog-query";
import type { PizzaCatalog, PricesBySize } from "./pizza-pricing";

type Rows = Awaited<ReturnType<typeof pizzaCatalogQuery>>;

const bySize = (prices: ReadonlyArray<{ sizeId: string; priceCents: number }>): PricesBySize =>
  Object.fromEntries(prices.map((p) => [p.sizeId, p.priceCents]));

/** Converte as linhas do banco para o formato das regras de preço. */
export function toPizzaCatalog({ sizes, flavors, crusts, doughs }: Rows): PizzaCatalog {
  return {
    sizes: sizes.map(({ id, name, maxFlavors, active }) => ({ id, name, maxFlavors, active })),
    flavors: flavors.map((f) => ({ id: f.id, name: f.name, available: f.isAvailable, prices: bySize(f.prices) })),
    crusts: crusts.map((c) => ({ id: c.id, name: c.name, active: c.active, prices: bySize(c.prices) })),
    doughs: doughs.map(({ id, name, active }) => ({ id, name, active })),
  };
}
