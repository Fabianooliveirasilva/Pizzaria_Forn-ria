import { z } from "zod";
import { MAX_LINE_QUANTITY } from "@/server/pizza-pricing";

const id = z.string().min(1).max(40);

/** O cliente envia só IDs e escolhas; campos de preço enviados a mais são descartados. */
export const pizzaItem = z.object({
  sizeId: id,
  flavorIds: z.array(id).min(1).max(4),
  doughId: id,
  crustId: id.nullish(),
  quantity: z.int().min(1).max(MAX_LINE_QUANTITY),
});

export const quoteRequest = z.object({ items: z.array(pizzaItem).min(1).max(30) });
