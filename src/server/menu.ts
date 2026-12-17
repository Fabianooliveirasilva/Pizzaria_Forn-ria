import { toComboRule, toPizzaCatalog } from "./catalog-map";
import type { ComboRow, pizzaCatalogQuery } from "./catalog-query";
import { comboAvailableOn } from "./combo-pricing";

type CategoryRow = {
  name: string;
  active: boolean;
  products: Array<{
    id: string;
    name: string;
    description: string;
    priceCents: number;
    imageUrl: string | null;
    isAvailable: boolean;
    deletedAt: Date | null;
  }>;
};

/** Formato público do cardápio: lista campo a campo para nada interno escapar. */
export function publicMenu(rows: Awaited<ReturnType<typeof pizzaCatalogQuery>>, categories: CategoryRow[]) {
  const { sizes, crusts, doughs } = toPizzaCatalog(rows);
  return {
    sizes: rows.sizes
      .filter((s) => s.active)
      .map(({ id, name, diameterCm, slices }) => ({
        id,
        name,
        diameterCm,
        slices,
        maxFlavors: sizes.find((s) => s.id === id)!.maxFlavors,
      })),
    flavors: rows.flavors.map((f) => ({
      id: f.id,
      slug: f.slug,
      name: f.name,
      group: f.group.name,
      groupId: f.groupId,
      ingredients: f.ingredients,
      imageUrl: f.imageUrl,
      available: f.isAvailable,
      featured: f.isFeatured,
      toppings: f.toppings,
      prices: Object.fromEntries(f.prices.map((p) => [p.sizeId, p.priceCents])),
    })),
    crusts: crusts.filter((c) => c.active).map(({ id, name, prices }) => ({ id, name, prices })),
    doughs: doughs.filter((d) => d.active).map(({ id, name }) => ({ id, name })),
    categories: categories
      .filter((c) => c.active)
      .map((c) => ({
        name: c.name,
        products: c.products
          .filter((p) => !p.deletedAt)
          .map(({ id, name, description, priceCents, imageUrl, isAvailable }) => ({
            id,
            name,
            description,
            priceCents,
            imageUrl,
            available: isAvailable,
          })),
      })),
  };
}

/** Combos à venda; `today` diz se valem agora (promoções de dia marcado). */
export function publicCombos(rows: ComboRow[], catalog: Awaited<ReturnType<typeof pizzaCatalogQuery>>, now: Date) {
  /** Quanto custaria separado: a pizza permitida mais barata no tamanho, mais os itens. */
  const regular = (row: ComboRow) => {
    const groupIds = new Set(row.groups.map((g) => g.groupId));
    const pizzas = catalog.flavors.flatMap((f) =>
      f.isAvailable && groupIds.has(f.groupId) ? f.prices.filter((p) => p.sizeId === row.sizeId).map((p) => p.priceCents) : [],
    );
    if (pizzas.length === 0) return null;
    return Math.min(...pizzas) + row.items.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0);
  };
  return rows
    .filter((row) => row.active && row.size.active && toComboRule(row).items.every((i) => i.available))
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      imageUrl: row.imageUrl,
      priceCents: row.priceCents,
      sizeId: row.sizeId,
      sizeName: row.size.name,
      maxFlavors: row.size.maxFlavors,
      groupIds: row.groups.map((g) => g.groupId),
      groups: row.groups.map((g) => g.group.name),
      includes: row.items.map((i) => `${i.quantity}× ${i.product.name}`),
      days: row.days,
      today: comboAvailableOn(row, now),
      regularCents: regular(row),
    }));
}
