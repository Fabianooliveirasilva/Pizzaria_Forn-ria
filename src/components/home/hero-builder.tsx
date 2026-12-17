"use client";

import Link from "next/link";
import { useState } from "react";
import { PizzaDisc } from "@/components/builder/pizza-disc";
import { HeroCopy, heroGrid } from "./hero-copy";
import type { MenuFlavor } from "@/server/storefront";

type Flavor = Pick<MenuFlavor, "id" | "name" | "imageUrl">;

export function HeroBuilder({ flavors }: { flavors: [Flavor, Flavor, ...Flavor[]] }) {
  const [left, setLeft] = useState<Flavor>(flavors[0]);
  const [right, setRight] = useState<Flavor>(flavors[1]);
  const [changed, setChanged] = useState(false);
  const whole = left.id === right.id;

  function pick(set: (flavor: Flavor) => void) {
    return (flavor: Flavor) => {
      setChanged(true);
      set(flavor);
    };
  }

  return (
    <section id="meio-a-meio" className="overflow-hidden bg-verde text-farinha">
      <div className={heroGrid}>
        <HeroCopy />
        <figure className="hero-disc mx-auto w-full max-w-[min(34rem,calc(100svh-15rem))] min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="rounded-full bg-farinha p-2 sm:p-3">
            <PizzaDisc flavors={whole ? [left] : [left, right]} sizes="(min-width: 1024px) 40rem, 92vw" animate={changed} />
          </div>
          <figcaption aria-live="polite" className="mt-5 text-center font-display text-2xl italic">
            {whole ? `${left.name} inteira` : `Meio ${left.name.toLowerCase()}, meio ${right.name.toLowerCase()}`}
          </figcaption>
        </figure>
        <div className="grid max-w-md gap-5 lg:self-start">
          <HalfPicker flavors={flavors} legend="Metade esquerda" name="left" value={left.id} onChange={pick(setLeft)} />
          <HalfPicker flavors={flavors} legend="Metade direita" name="right" value={right.id} onChange={pick(setRight)} />
          <div className="mt-1 flex flex-wrap gap-3">
            <Link href="/montar" className="flex min-h-12 items-center rounded-full bg-farinha px-7 font-semibold text-verde hover:bg-salvia">
              Montar minha pizza
            </Link>
            <Link href="/cardapio" className="flex min-h-12 items-center rounded-full border border-farinha/50 px-7 font-semibold hover:border-farinha">
              Ver cardápio
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function HalfPicker({
  flavors,
  legend,
  name,
  value,
  onChange,
}: {
  flavors: Flavor[];
  legend: string;
  name: string;
  value: string;
  onChange: (flavor: Flavor) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {flavors.map((flavor) => (
          <label
            key={flavor.id}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-farinha/35 px-4 text-sm transition-colors hover:border-farinha has-checked:border-farinha has-checked:bg-farinha has-checked:text-verde has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ouro"
          >
            <input type="radio" name={name} value={flavor.id} checked={value === flavor.id} onChange={() => onChange(flavor)} className="sr-only" />
            {flavor.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
