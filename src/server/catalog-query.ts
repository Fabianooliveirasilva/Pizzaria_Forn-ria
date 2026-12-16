import type { PrismaClient } from "@/generated/prisma/client";

/** Lê o que está à venda ou visível no cardápio (sabores excluídos ficam de fora). */
export async function pizzaCatalogQuery(db: PrismaClient) {
  const [sizes, flavors, crusts, doughs] = await Promise.all([
    db.pizzaSize.findMany({ orderBy: { sortOrder: "asc" } }),
    db.flavor.findMany({
      where: { deletedAt: null },
      include: { prices: true, group: true },
      orderBy: [{ group: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    }),
    db.crust.findMany({ include: { prices: true }, orderBy: { sortOrder: "asc" } }),
    db.dough.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return { sizes, flavors, crusts, doughs };
}
