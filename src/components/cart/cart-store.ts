"use client";

import { useEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addEntry, type CartEntry, parseStoredCart, setQuantity } from "@/lib/cart";

interface CartState {
  entries: CartEntry[];
  add: (entry: Omit<CartEntry, "id">) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      entries: [],
      add: (entry) => set((s) => ({ entries: addEntry(s.entries, entry, crypto.randomUUID()) })),
      setQuantity: (id, quantity) => set((s) => ({ entries: setQuantity(s.entries, id, quantity) })),
      clear: () => set({ entries: [] }),
    }),
    {
      name: "forneria.cart",
      version: 1,
      skipHydration: true,
      partialize: (state) => ({ entries: state.entries }),
      merge: (saved, current) => ({ ...current, entries: parseStoredCart((saved as Partial<CartState> | undefined)?.entries) }),
    },
  ),
);

const subscribe = (change: () => void) => useCartStore.persist.onFinishHydration(change);

/** O servidor não conhece o carrinho: só mostre o conteúdo quando `ready` for verdadeiro. */
export function useCart() {
  const state = useCartStore();
  const ready = useSyncExternalStore(subscribe, () => useCartStore.persist.hasHydrated(), () => false);
  useEffect(() => {
    if (!useCartStore.persist.hasHydrated()) void useCartStore.persist.rehydrate();
  }, []);
  return { ...state, ready };
}
