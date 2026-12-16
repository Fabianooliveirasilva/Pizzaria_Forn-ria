import type { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import type { pizzaItem } from "@/schemas/quote";
import { toPizzaCatalog } from "./catalog-map";
import { pizzaCatalogQuery } from "./catalog-query";
import { pricePizza } from "./pizza-pricing";

/** Preço oficial: catálogo e regra de cobrança lidos do banco no momento do pedido. */
export async function quoteItems(db: PrismaClient, items: Array<z.infer<typeof pizzaItem>>) {
  const [rows, settings] = await Promise.all([pizzaCatalogQuery(db), db.storeSettings.findUniqueOrThrow({ where: { id: 1 } })]);
  const catalog = toPizzaCatalog(rows);
  const lines = items.map((item) => pricePizza(catalog, item, settings.pricingMode));
  return {
    items: lines,
    subtotalCents: lines.reduce((sum, line) => sum + line.lineTotalCents, 0),
    pricingMode: settings.pricingMode,
  };
}
