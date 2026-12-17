import Image from "next/image";
import { Assembly } from "./assembly";

export type DiscFlavor = { id: string; name: string; imageUrl: string | null; toppings?: readonly string[] };

/** Qual sabor está sendo montado; `run` muda a cada clique para a animação recomeçar. */
export type AssemblyRun = { id: string; run: number } | null;

/** Disco da pizza visto de cima, com uma fatia por sabor (frações iguais, 1 a 4). */
export function PizzaDisc({
  flavors,
  sizes,
  priority,
  animate,
  assemble,
}: {
  flavors: readonly DiscFlavor[];
  sizes: string;
  priority?: boolean;
  /** Sabores que entrarem a partir de agora chegam girando. */
  animate?: boolean;
  assemble?: AssemblyRun;
}) {
  const count = flavors.length;
  const label = count === 0 ? "Pizza ainda sem sabores" : count === 1 ? `Pizza de ${flavors[0]!.name}` : `Pizza dividida: ${flavors.map((f) => f.name).join(", ")}`;

  return (
    <div role="img" aria-label={label} className="relative aspect-square w-full overflow-hidden rounded-full bg-massa">
      {count === 0 && <NoPhoto />}
      {flavors.map((flavor, index) => (
        <div key={`${index}-${flavor.id}`} className={animate ? "disc-slice absolute inset-0" : "absolute inset-0"} style={{ clipPath: slicePath(index, count) }}>
          {flavor.imageUrl ? (
            <Image
              src={flavor.imageUrl}
              alt=""
              fill
              sizes={sizes}
              quality={priority ? 60 : 75}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              className="object-cover"
            />
          ) : (
            <NoPhoto />
          )}
          {assemble?.id === flavor.id && (
            <Assembly key={assemble.run} id={flavor.id} toppings={flavor.toppings ?? []} index={index} count={count} />
          )}
        </div>
      ))}
      {count > 1 &&
        flavors.map((flavor, index) => (
          <span
            key={`cut-${flavor.id}-${index}`}
            aria-hidden
            className="absolute bottom-1/2 left-[calc(50%-1px)] h-1/2 w-0.5 origin-bottom bg-farinha"
            style={{ transform: `rotate(${(index * 360) / count + 180}deg)` }}
          />
        ))}
    </div>
  );
}

/** Setor circular como polígono; o primeiro sabor de uma meio a meio fica à esquerda. */
function slicePath(index: number, count: number): string | undefined {
  if (count === 1) return undefined;
  const points = ["50% 50%"];
  const steps = 8;
  for (let step = 0; step <= steps; step++) {
    const angle = ((index + step / steps) / count) * 2 * Math.PI + Math.PI;
    points.push(`${(50 + 75 * Math.sin(angle)).toFixed(2)}% ${(50 - 75 * Math.cos(angle)).toFixed(2)}%`);
  }
  return `polygon(${points.join(",")})`;
}

/** Sabor ainda sem fotografia: massa desenhada, sem imitar uma foto. */
function NoPhoto() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-full bg-massa text-carvao/35">
      <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {[0, 45, 90, 135].map((angle) => (
        <line key={angle} x1="50" y1="7" x2="50" y2="93" stroke="currentColor" strokeWidth="0.8" transform={`rotate(${angle} 50 50)`} />
      ))}
    </svg>
  );
}
