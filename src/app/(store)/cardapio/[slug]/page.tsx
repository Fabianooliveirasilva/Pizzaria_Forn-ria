import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReplayDisc } from "@/components/builder/replay-disc";
import { formatBRL } from "@/lib/money";
import { getMenu } from "@/server/storefront";

type Props = PageProps<"/cardapio/[slug]">;

async function findFlavor(params: Props["params"]) {
  const [{ slug }, menu] = await Promise.all([params, getMenu()]);
  const flavor = menu.flavors.find((f) => f.slug === slug);
  return { flavor, sizes: menu.sizes };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { flavor } = await findFlavor(params);
  if (!flavor) return { title: "Sabor não encontrado" };
  return { title: flavor.name, description: flavor.ingredients, alternates: { canonical: `/cardapio/${flavor.slug}` } };
}

export default function FlavorPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-7xl px-5 py-24">Carregando o sabor</p>}>
      <FlavorContent params={params} />
    </Suspense>
  );
}

async function FlavorContent({ params }: Pick<Props, "params">) {
  const { flavor, sizes } = await findFlavor(params);
  if (!flavor) notFound();

  return (
    <article className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 py-14 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <ReplayDisc flavor={flavor} sizes="(min-width: 1024px) 28rem, 90vw" priority autoplay />
        <p className="mt-3 text-center text-sm text-cinza">Toque na pizza para ver a montagem de novo.</p>
      </div>
      <div>
        <Link href="/cardapio" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Voltar ao cardápio
        </Link>
        <h1 className="mt-4 font-display text-4xl font-medium break-words italic sm:text-5xl lg:text-6xl">{flavor.name}</h1>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-cinza">{flavor.ingredients}</p>
        {flavor.available ? (
          <Link
            href={`/montar?sabor=${flavor.slug}`}
            className="mt-6 inline-flex min-h-12 items-center rounded-full bg-farinha px-7 font-semibold text-preto hover:bg-salvia"
          >
            Montar com este sabor
          </Link>
        ) : (
          <p className="mt-4 font-semibold text-ouro">Indisponível no momento</p>
        )}
        <table className="mt-8 w-full max-w-md text-left">
          <caption className="sr-only">Preço da pizza inteira de {flavor.name} por tamanho</caption>
          <thead>
            <tr className="border-b border-farinha/30">
              <th scope="col" className="py-2">Tamanho</th>
              <th scope="col" className="py-2">Fatias</th>
              <th scope="col" className="py-2 text-right">Preço</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {sizes.map((size) => (
              <tr key={size.id} className="border-b border-farinha/10">
                <th scope="row" className="py-2 font-normal">{size.name}</th>
                <td className="py-2 text-cinza">{size.slices}</td>
                <td className="py-2 text-right">{flavor.prices[size.id] === undefined ? "Não disponível" : formatBRL(flavor.prices[size.id]!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
