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

export async function comboQuery(db: PrismaClient, ids?: string[]) {
  return db.combo.findMany({
    where: { deletedAt: null, ...(ids && { id: { in: ids } }) },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      size: true,
      groups: { include: { group: true } },
      items: { include: { product: { include: { category: true } } } },
    },
  });
}

export type ComboRow = Awaited<ReturnType<typeof comboQuery>>[number];
