import { toPizzaCatalog } from "./catalog-map";
import type { pizzaCatalogQuery } from "./catalog-query";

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
      ingredients: f.ingredients,
      imageUrl: f.imageUrl,
      available: f.isAvailable,
      featured: f.isFeatured,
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
