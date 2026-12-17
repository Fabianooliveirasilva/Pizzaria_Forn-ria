import { z } from "zod";
import { cartItem } from "@/schemas/quote";
import { MAX_LINE_QUANTITY } from "@/server/pizza-pricing";

export const MAX_LINES = 30;

/** `label` e `discs` servem só para exibir; o preço vem sempre do servidor. */
const entrySchema = z.object({
  id: z.string(),
  label: z.string(),
  discs: z.array(z.object({ id: z.string(), name: z.string(), imageUrl: z.string().startsWith("/").nullable() })),
  item: cartItem,
});

export type CartEntry = z.infer<typeof entrySchema>;

/** localStorage pode ter sido editado ou ser de uma versão antiga. */
export function parseStoredCart(value: unknown): CartEntry[] {
  const result = z.array(entrySchema).max(MAX_LINES).safeParse(value);
  return result.success ? result.data : [];
}

const signature = ({ item }: Pick<CartEntry, "item">) => JSON.stringify({ ...item, quantity: 0 });
const clamp = (quantity: number) => Math.min(quantity, MAX_LINE_QUANTITY);

export function addEntry(cart: CartEntry[], entry: Omit<CartEntry, "id">, id: string): CartEntry[] {
  const same = cart.find((e) => signature(e) === signature(entry));
  if (same) return setQuantity(cart, same.id, same.item.quantity + entry.item.quantity);
  if (cart.length >= MAX_LINES) return cart;
  return [...cart, { ...entry, id, item: { ...entry.item, quantity: clamp(entry.item.quantity) } }];
}

export function setQuantity(cart: CartEntry[], id: string, quantity: number): CartEntry[] {
  if (quantity < 1) return cart.filter((e) => e.id !== id);
  return cart.map((e) => (e.id === id ? { ...e, item: { ...e.item, quantity: clamp(quantity) } } : e));
}
