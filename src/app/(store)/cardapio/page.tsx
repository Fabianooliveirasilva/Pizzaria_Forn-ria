import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ReplayDisc } from "@/components/builder/replay-disc";
import { ComboList } from "@/components/menu/combo-list";
import { AddProductButton } from "@/components/cart/add-product-button";
import { CategoryNav } from "@/components/menu/category-nav";
import { formatBRL } from "@/lib/money";
import { slugify } from "@/lib/site";
import { getMenu, type MenuFlavor } from "@/server/storefront";

export const metadata: Metadata = {
  title: "Cardápio",
  description: "Sabores de pizza, preços por tamanho, bebidas e sobremesas da Fornéria.",
  alternates: { canonical: "/cardapio" },
};

export default function CardapioPage() {
  return (
    <>
      <div className="bg-verde text-farinha">
        <h1 className="mx-auto max-w-7xl px-5 py-10 font-display text-5xl font-medium sm:text-6xl">Cardápio</h1>
      </div>
      <Suspense fallback={<MenuFallback />}>
        <MenuContent />
      </Suspense>
    </>
  );
}

const section = "mx-auto max-w-7xl scroll-mt-24 px-5 py-14";

async function MenuContent() {
  const menu = await getMenu();
  const groups = [...new Set(menu.flavors.map((f) => f.group))];
  const categories = menu.categories.filter((c) => c.products.length > 0);
  const nav = [...(menu.combos.length ? ["Combos"] : []), ...groups, ...categories.map((c) => c.name)].map((label) => ({ id: slugify(label), label }));

  if (nav.length === 0) return <p className={section}>O cardápio está sendo atualizado. Volte em alguns minutos.</p>;

  return (
    <>
      <CategoryNav items={nav} />
      {menu.combos.length > 0 && (
        <section id="combos" className={section}>
          <h2 className="font-display text-4xl font-medium">Combos</h2>
          <ComboList combos={menu.combos} />
        </section>
      )}
      {groups.map((group) => (
        <section key={group} id={slugify(group)} className={section}>
          <h2 className="font-display text-4xl font-medium">{group}</h2>
          <ul className="mt-8 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
            {menu.flavors
              .filter((f) => f.group === group)
              .map((flavor) => (
                <FlavorItem key={flavor.id} flavor={flavor} sizes={menu.sizes} />
              ))}
          </ul>
        </section>
      ))}
      {categories.map((category) => (
        <section key={category.name} id={slugify(category.name)} className={section}>
          <h2 className="font-display text-4xl font-medium">{category.name}</h2>
          <ul className="mt-8 grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-2">
            {category.products.map((product) => (
              <li key={product.id} className="flex gap-4 border-b border-farinha/10 pb-4">
                {product.imageUrl && (
                  <Image src={product.imageUrl} alt="" width={96} height={96} sizes="6rem" className={`size-20 shrink-0 rounded-lg object-cover sm:size-24 ${product.available ? "" : "grayscale"}`} />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-2xl italic">{product.name}</h3>
                  <p className="text-cinza">{product.description}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
                    <p className="font-semibold tabular-nums">{formatBRL(product.priceCents)}</p>
                    {product.available && <AddProductButton productId={product.id} name={product.name} />}
                  </div>
                  {!product.available && <Unavailable />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function FlavorItem({ flavor, sizes }: { flavor: MenuFlavor; sizes: Array<{ id: string }> }) {
  const prices = sizes.flatMap((s) => flavor.prices[s.id] ?? []);
  return (
    <li className="flex items-center gap-5">
      <div className={`w-28 shrink-0 sm:w-36 ${flavor.available ? "" : "grayscale"}`}>
        <ReplayDisc flavor={flavor} sizes="9rem" />
      </div>
      <Link href={`/cardapio/${flavor.slug}`} className="group min-w-0">
          <h3 className="font-display text-2xl break-words italic underline-offset-4 group-hover:underline sm:text-3xl">{flavor.name}</h3>
          <p className="mt-1 leading-relaxed text-cinza">{flavor.ingredients}</p>
          {!flavor.available ? (
            <Unavailable />
          ) : (
            prices.length > 0 && <p className="mt-2 font-semibold tabular-nums">A partir de {formatBRL(Math.min(...prices))}</p>
          )}
      </Link>
    </li>
  );
}

const Unavailable = () => <p className="mt-2 font-semibold text-ouro">Indisponível no momento</p>;

function MenuFallback() {
  return (
    <div className={`${section} grid gap-10 lg:grid-cols-2`} aria-busy="true">
      <span className="sr-only">Carregando o cardápio</span>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} aria-hidden className="flex items-center gap-5">
          <div className="size-28 shrink-0 rounded-full bg-farinha/10 sm:size-36" />
          <div className="h-16 w-full max-w-xs rounded bg-farinha/10" />
        </div>
      ))}
    </div>
  );
}
