"use client";

import Link from "next/link";
import { useCart } from "./cart-store";

export function CartLink() {
  const { entries, ready } = useCart();
  const count = ready ? entries.reduce((sum, e) => sum + e.item.quantity, 0) : 0;
  return (
    <Link href="/carrinho" className="flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-8 hover:underline">
      Carrinho
      <span className="grid size-6 place-items-center rounded-full bg-farinha text-xs text-verde tabular-nums">
        {count}
        <span className="sr-only"> {count === 1 ? "item" : "itens"}</span>
      </span>
    </Link>
  );
}
