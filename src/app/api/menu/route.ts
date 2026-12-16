import { connection } from "next/server";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { pizzaCatalogQuery } from "@/server/catalog-query";
import { publicMenu } from "@/server/menu";

export const GET = route(async () => {
  await connection();
  const db = prisma();
  const [catalog, categories] = await Promise.all([
    pizzaCatalogQuery(db),
    db.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      include: { products: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } } },
    }),
  ]);
  return publicMenu(catalog, categories);
});
