"use client";

import { useState } from "react";
import { type DiscFlavor, PizzaDisc } from "./pizza-disc";

/** Disco que mostra a pizza sendo montada ao clicar (e, se `autoplay`, ao abrir a página). */
export function ReplayDisc({ flavor, sizes, autoplay, priority }: { flavor: DiscFlavor; sizes: string; autoplay?: boolean; priority?: boolean }) {
  const [run, setRun] = useState(autoplay ? 0 : -1);
  return (
    <button
      type="button"
      onClick={() => setRun((n) => n + 1)}
      aria-label={`Ver a montagem da pizza de ${flavor.name}`}
      className="group/disc block w-full cursor-pointer rounded-full"
    >
      <span className="block transition-transform duration-300 group-hover/disc:scale-[1.03]">
        <PizzaDisc flavors={[flavor]} sizes={sizes} priority={priority} assemble={run >= 0 ? { id: flavor.id, run } : null} />
      </span>
    </button>
  );
}
