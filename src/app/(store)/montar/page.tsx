import type { Metadata } from "next";
import { Suspense } from "react";
import { PizzaBuilder } from "@/components/builder/pizza-builder";
import { getMenu } from "@/server/storefront";

export const metadata: Metadata = {
  title: "Monte sua pizza",
  description: "Escolha tamanho, sabores, massa e borda e veja o preço na hora.",
  alternates: { canonical: "/montar" },
};

type Props = PageProps<"/montar">;

export default function MontarPage({ searchParams }: Props) {
  return (
    <>
      <div className="bg-verde text-farinha">
        <h1 className="mx-auto max-w-7xl px-5 py-6 font-display text-4xl font-medium sm:text-5xl">Monte sua pizza</h1>
      </div>
      <Suspense fallback={<p className="mx-auto max-w-7xl px-5 py-24" aria-busy="true">Preparando o montador</p>}>
        <Builder searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Builder({ searchParams }: Pick<Props, "searchParams">) {
  const [{ sabor, combo: comboSlug }, menu] = await Promise.all([searchParams, getMenu()]);
  const combo = typeof comboSlug === "string" ? menu.combos.find((c) => c.slug === comboSlug && c.today) : undefined;
  if (menu.sizes.length === 0 || menu.doughs.length === 0) {
    return <p className="mx-auto max-w-7xl px-5 py-24">O montador está sendo atualizado. Volte em alguns minutos.</p>;
  }
  const initial = menu.flavors.find((f) => f.slug === sabor)?.id;
  return <PizzaBuilder key={`${combo?.id}-${initial}`} menu={menu} initialFlavorId={initial} combo={combo} />;
}
