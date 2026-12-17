import { PizzaDisc } from "@/components/builder/pizza-disc";

/** Miniatura do disco: a mesma assinatura visual no carrinho, no checkout e no acompanhamento. */
export function ItemDisc({ flavors }: { flavors: Array<{ id: string; name: string; imageUrl: string | null }> }) {
  if (flavors.length === 0) return null;
  return (
    <div className="w-20 shrink-0">
      <PizzaDisc flavors={flavors} sizes="5rem" />
    </div>
  );
}
