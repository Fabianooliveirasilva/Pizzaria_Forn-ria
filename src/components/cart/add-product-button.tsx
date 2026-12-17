"use client";

import { useState } from "react";
import { useCart } from "./cart-store";

export function AddProductButton({ productId, name }: { productId: string; name: string }) {
  const { add, ready } = useCart();
  const [added, setAdded] = useState(0);
  return (
    <>
      <button
        type="button"
        disabled={!ready}
        aria-label={`Adicionar ${name} ao carrinho`}
        onClick={() => {
          add({ label: name, discs: [], item: { kind: "PRODUCT", productId, quantity: 1 } });
          setAdded((n) => n + 1);
        }}
        className="mt-2 min-h-11 cursor-pointer rounded-full border border-farinha/40 px-4 text-sm font-semibold hover:border-farinha disabled:opacity-45"
      >
        Adicionar
      </button>
      <span role="status" className="sr-only">
        {added > 0 && `${name} no carrinho, ${added} ${added === 1 ? "vez" : "vezes"}`}
      </span>
    </>
  );
}
