"use client";

import { useState } from "react";
import { PizzaDisc } from "@/components/builder/pizza-disc";
import { previewFlavors, type PreviewFlavor } from "@/lib/preview-data";

export function HeroBuilder() {
  const [left, setLeft] = useState<PreviewFlavor>(previewFlavors[0]);
  const [right, setRight] = useState<PreviewFlavor>(previewFlavors[1]);
  const [changed, setChanged] = useState(false);
  const whole = left.id === right.id;

  function pick(set: (flavor: PreviewFlavor) => void) {
    return (flavor: PreviewFlavor) => {
      setChanged(true);
      set(flavor);
    };
  }

  return (
    <section className="overflow-hidden bg-verde text-farinha">
      <div className="mx-auto grid max-w-7xl items-center gap-x-12 gap-y-8 px-5 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_auto] lg:py-10">
        <div className="lg:self-end">
          <h1 className="font-display text-[clamp(2.75rem,5vw,4.25rem)] leading-none font-medium text-balance">
            Duas vontades cabem numa pizza.
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-salvia">
            Massa de fermentação longa e forno a lenha, no jeito italiano, em São José dos Campos.
          </p>
        </div>
        <figure className="hero-disc mx-auto w-full max-w-[min(34rem,calc(100svh-15rem))] min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="rounded-full bg-farinha p-2 sm:p-3">
            <PizzaDisc flavors={whole ? [left] : [left, right]} sizes="(min-width: 1024px) 40rem, 92vw" priority animate={changed} />
          </div>
          <figcaption aria-live="polite" className="mt-5 text-center font-display text-2xl italic">
            {whole ? `${left.name} inteira` : `Meio ${left.name.toLowerCase()}, meio ${right.name.toLowerCase()}`}
          </figcaption>
        </figure>
        <div className="grid max-w-md gap-5 lg:self-start">
          <HalfPicker legend="Metade esquerda" name="left" value={left.id} onChange={pick(setLeft)} />
          <HalfPicker legend="Metade direita" name="right" value={right.id} onChange={pick(setRight)} />
        </div>
      </div>
    </section>
  );
}

function HalfPicker({ legend, name, value, onChange }: { legend: string; name: string; value: string; onChange: (f: PreviewFlavor) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {previewFlavors.map((flavor) => (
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
