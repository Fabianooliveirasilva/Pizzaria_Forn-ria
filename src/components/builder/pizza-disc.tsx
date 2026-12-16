import Image from "next/image";

export type DiscFlavor = { id: string; name: string };

/** Disco da pizza visto de cima, com uma fatia por sabor (frações iguais, 1 a 4). */
export function PizzaDisc({
  flavors,
  sizes,
  priority,
  animate,
}: {
  flavors: readonly DiscFlavor[];
  sizes: string;
  priority?: boolean;
  /** Sabores que entrarem a partir de agora chegam girando. */
  animate?: boolean;
}) {
  const count = flavors.length;
  const label = count === 1 ? `Pizza de ${flavors[0]!.name}` : `Pizza dividida: ${flavors.map((f) => f.name).join(", ")}`;

  return (
    <div role="img" aria-label={label} className="relative aspect-square w-full overflow-hidden rounded-full bg-massa">
      {flavors.map((flavor, index) => (
        <div key={`${index}-${flavor.id}`} className={animate ? "disc-slice absolute inset-0" : "absolute inset-0"} style={{ clipPath: slicePath(index, count) }}>
          <Image src={`/images/sabores/${flavor.id}.webp`} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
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
