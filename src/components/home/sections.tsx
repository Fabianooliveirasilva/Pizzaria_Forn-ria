import Image from "next/image";
import { PizzaDisc } from "@/components/builder/pizza-disc";
import { previewFlavors, sizes } from "@/lib/preview-data";

export function Flavors() {
  return (
    <section id="sabores" className="mx-auto max-w-7xl px-5 py-20">
      <h2 className="font-display text-5xl font-medium">Sabores da casa</h2>
      <ul className="mt-12 grid gap-x-14 gap-y-12 md:grid-cols-2">
        {previewFlavors.map((flavor) => (
          <li key={flavor.id} className="flex items-center gap-6">
            <div className="w-32 shrink-0 sm:w-44">
              <PizzaDisc flavors={[flavor]} sizes="11rem" />
            </div>
            <div>
              <h3 className="font-display text-3xl leading-tight italic">{flavor.name}</h3>
              <p className="mt-2 max-w-xs leading-relaxed text-grafite">{flavor.ingredients}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const largest = Math.max(...sizes.map((s) => s.cm));

export function Sizes() {
  return (
    <section id="tamanhos" className="border-t border-carvao/15">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <h2 className="font-display text-5xl font-medium">Quatro tamanhos</h2>
        <p className="mt-4 max-w-lg leading-relaxed text-grafite">
          Desenhados na proporção real. Na pizza com mais de um sabor, você paga a média deles.
        </p>
        <ul className="mt-14 grid grid-cols-2 items-end gap-x-6 gap-y-12 lg:grid-cols-4">
          {sizes.map((size) => (
            <li key={size.name} className="flex flex-col items-center text-center">
              <div className="flex w-full max-w-64 justify-center">
                <Wheel slices={size.slices} scale={size.cm / largest} />
              </div>
              <h3 className="mt-5 font-display text-3xl italic">{size.name}</h3>
              <p className="mt-1 text-grafite tabular-nums">
                {size.cm} cm, {size.slices} fatias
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
    <svg viewBox="-50 -50 100 100" aria-hidden className="text-pomodoro" style={{ width: `${scale * 100}%` }}>
      <circle r="49" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle r="42" fill="none" stroke="currentColor" strokeWidth="0.6" />
      {Array.from({ length: slices }, (_, i) => (
        <line key={i} y2="-49" stroke="currentColor" strokeWidth="0.8" transform={`rotate(${(i * 360) / slices})`} />
      ))}
    </svg>
  );
}

export function Oven() {
  return (
    <section id="forno" className="grid bg-carvao text-farinha md:grid-cols-2">
      <div className="relative min-h-80 md:min-h-[32rem]">
        <Image src="/images/casa/forno.webp" alt="Pizzas assando ao lado da lenha em brasa dentro do forno" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col justify-center px-5 py-16 md:px-16">
        <h2 className="font-display text-5xl leading-none font-medium">Primeiro o tempo, depois o fogo.</h2>
        <p className="mt-6 max-w-md leading-relaxed text-salvia">
          A massa descansa devagar antes de ser aberta à mão. No forno a lenha, a borda cresce e ganha as manchas
          escuras que são a marca do fogo direto.
        </p>
      </div>
    </section>
  );
}
