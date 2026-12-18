import Link from "next/link";
import { ReplayDisc } from "@/components/builder/replay-disc";
import { formatBRL } from "@/lib/money";
import { slugify } from "@/lib/site";
import type { getStore, Menu, MenuFlavor } from "@/server/storefront";

type Store = Awaited<ReturnType<typeof getStore>>;

const container = "mx-auto max-w-7xl px-5 py-20";
const title = "font-display text-4xl font-medium sm:text-5xl";

export function Flavors({ flavors }: { flavors: MenuFlavor[] }) {
  return (
    <section id="sabores" className={container}>
      <h2 className={title}>Sabores da casa</h2>
      <p className="mt-4 max-w-lg leading-relaxed text-cinza">Toque em uma pizza para ver como ela é montada.</p>
      <ul className="mt-12 grid grid-cols-1 gap-x-14 gap-y-12 md:grid-cols-2">
        {flavors.map((flavor) => (
          <li key={flavor.id} className="flex items-center gap-4 sm:gap-6">
            <div className="w-24 shrink-0 sm:w-44">
              <ReplayDisc flavor={flavor} sizes="11rem" />
            </div>
            <Link href={`/cardapio/${flavor.slug}`} className="group min-w-0">
                <h3 className="font-display text-2xl leading-tight break-words italic underline-offset-4 group-hover:underline sm:text-3xl">{flavor.name}</h3>
                <p className="mt-2 max-w-xs leading-relaxed text-cinza">{flavor.ingredients}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Sizes({ sizes, pricingMode }: { sizes: Menu["sizes"]; pricingMode: Store["pricingMode"] }) {
  const largest = Math.max(...sizes.map((s) => s.diameterCm));
  return (
    <section id="tamanhos" className="border-t border-farinha/15">
      <div className={container}>
        <h2 className={title}>Tamanhos</h2>
        <p className="mt-4 max-w-lg leading-relaxed text-cinza">
          Desenhados na proporção real. Na pizza com mais de um sabor,{" "}
          {pricingMode === "AVERAGE" ? "você paga a média deles." : "vale o preço do sabor mais caro."}
        </p>
        <ul className="mt-14 grid grid-cols-2 items-end gap-x-6 gap-y-12 lg:grid-cols-4">
          {sizes.map((size) => (
            <li key={size.id} className="flex flex-col items-center text-center">
              <div className="flex w-full max-w-64 justify-center">
                <Wheel slices={size.slices} scale={size.diameterCm / largest} />
              </div>
              <h3 className="mt-5 font-display text-3xl italic">{size.name}</h3>
              <p className="mt-1 text-cinza tabular-nums">
                {size.diameterCm} cm, {size.slices} fatias
              </p>
              <p className="font-semibold">{size.maxFlavors === 1 ? "1 sabor" : `até ${size.maxFlavors} sabores`}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Wheel({ slices, scale }: { slices: number; scale: number }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className="text-brasa" style={{ width: `${scale * 100}%` }}>
      <circle r="49" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle r="42" fill="none" stroke="currentColor" strokeWidth="0.6" />
      {Array.from({ length: slices }, (_, i) => (
        <line key={i} y2="-49" stroke="currentColor" strokeWidth="0.8" transform={`rotate(${(i * 360) / slices})`} />
      ))}
    </svg>
  );
}

export function MenuShortcuts({ groups, coupons }: { groups: string[]; coupons: Store["coupons"] }) {
  return (
    <section aria-labelledby="atalhos-titulo" className="border-t border-farinha/15">
      <div className={container}>
        <h2 id="atalhos-titulo" className={title}>
          No cardápio
        </h2>
        <ul className="mt-10 flex flex-wrap gap-x-10 gap-y-2">
          {groups.map((group) => (
            <li key={group}>
              <Link href={`/cardapio#${slugify(group)}`} className="flex min-h-12 items-center font-display text-3xl italic underline-offset-8 hover:underline">
                {group}
              </Link>
            </li>
          ))}
        </ul>
        {coupons.length > 0 && (
          <ul className="mt-12 grid gap-4">
            {coupons.map((coupon) => (
              <li key={coupon.code} className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-t border-dashed border-ouro/60 pt-4">
                <strong className="text-xl tracking-wide text-ouro">{coupon.code}</strong>
                <span className="text-cinza">{coupon.description}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function StoreInfo({ store }: { store: Store }) {
  return (
    <section id="informacoes" className="border-t border-farinha/15">
      <div className={`${container} grid gap-14 lg:grid-cols-2`}>
        <div>
          <h2 className={title}>Horários</h2>
          <p className="mt-4 font-semibold">{store.status.label}</p>
          <dl className="mt-6 max-w-sm">
            {store.week.map(({ day, hours }) => (
              <div key={day} className="flex justify-between gap-6 border-b border-farinha/10 py-2">
                <dt>{day}</dt>
                <dd className="text-cinza tabular-nums">{hours}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className={title}>Entrega e retirada</h2>
          <p className="mt-4 max-w-md leading-relaxed text-cinza">
            Pedido mínimo de {formatBRL(store.minOrderCents)} para entrega. Na retirada não há mínimo, e o preparo leva cerca de{" "}
            {store.prepMinutes} minutos.
          </p>
          <ul className="mt-6 grid gap-5">
            {store.zones.map((zone) => (
              <li key={zone.name} className="border-b border-farinha/10 pb-4">
                <h3 className="font-semibold">{zone.name}</h3>
                <p className="text-cinza">{zone.neighborhoods.join(", ")}</p>
                <p className="tabular-nums">
                  Taxa de {formatBRL(zone.feeCents)}, cerca de {zone.etaMinutes} minutos
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
