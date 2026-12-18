import { z } from "zod";
import "./zod-config";
import { MAX_LINE_QUANTITY } from "@/server/pizza-pricing";

const id = z.string().min(1).max(40);
const quantity = z.int().min(1).max(MAX_LINE_QUANTITY);
const notes = z.string().trim().max(140).optional();

/** O cliente envia só IDs e escolhas; campos de preço enviados a mais são descartados. */
export const pizzaItem = z.object({
  kind: z.literal("PIZZA"),
  sizeId: id,
  flavorIds: z.array(id).min(1).max(4),
  doughId: id,
  crustId: id.nullish(),
  quantity,
  notes,
});

export const productItem = z.object({ kind: z.literal("PRODUCT"), productId: id, quantity });

export const comboItem = z.object({
  kind: z.literal("COMBO"),
  comboId: id,
  flavorIds: z.array(id).min(1).max(4),
  doughId: id,
  crustId: id.nullish(),
  quantity,
  notes,
});

export const cartItem = z.discriminatedUnion("kind", [pizzaItem, productItem, comboItem]);

export const fulfillment = z.enum(["DELIVERY", "PICKUP"]);

export const quoteRequest = z.object({
  items: z.array(cartItem).min(1).max(30),
  fulfillment: fulfillment.optional(),
  neighborhood: z.string().max(80).optional(),
  couponCode: z.string().trim().max(30).optional(),
});

export type CartItem = z.infer<typeof cartItem>;
export type QuoteRequest = z.infer<typeof quoteRequest>;
