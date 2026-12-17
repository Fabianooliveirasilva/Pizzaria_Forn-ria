import { BASES, type Topping, toppingLabels } from "@/lib/toppings";
import { bases, toppingArt } from "./topping-art";

/** Gerador pseudoaleatório com semente: a mesma pizza cai sempre do mesmo jeito (servidor e navegador iguais). */
function random(seedText: string) {
  let seed = [...seedText].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Montagem da fatia `index` de `count`: massa, molho e ingredientes caindo.
 * Cobre a foto e some no fim, revelando-a. Com movimento reduzido não aparece (ver globals.css).
 */
export function Assembly({ id, toppings, index, count }: { id: string; toppings: readonly string[]; index: number; count: number }) {
  const known = toppings.filter((t): t is Topping => t in toppingLabels);
  const base = bases[known.find((t) => BASES.includes(t)) ?? "molho-tomate"]!;
  const next = random(`${id}-${index}-${count}`);
  // mesmo cálculo de ângulo do recorte da fatia no disco
  const start = (index / count) * 2 * Math.PI + Math.PI;
  const span = (2 * Math.PI) / count;

  const pieces = known
    .filter((t) => !BASES.includes(t))
    .flatMap((topping) => {
      const art = toppingArt[topping as keyof typeof toppingArt];
      const amount = Math.max(2, Math.round(art.count / count));
      // desenhos pensados para um disco pequeno: ampliados para ler bem em qualquer tamanho
      const [min, max] = (art.size ?? [0.9, 1.15]).map((v) => v * 1.55) as [number, number];
      return Array.from({ length: amount }, (_, i) => {
        const radius = 35 * Math.sqrt(0.04 + 0.96 * next());
        const angle = start + span * (0.06 + 0.88 * next());
        return {
          key: `${topping}-${i}`,
          art,
          variant: i,
          x: 50 + radius * Math.sin(angle),
          y: 50 - radius * Math.cos(angle),
          rotate: Math.round(next() * 360),
          scale: min + (max - min) * next(),
        };
      });
    });

  const fallStart = 0.5;
  const fallWindow = 1.1;

  return (
    <svg viewBox="0 0 100 100" aria-hidden className="assembly absolute inset-0 size-full" style={{ animationDelay: `${fallStart + fallWindow + 0.75}s` }}>
      <circle cx="50" cy="50" r="50" fill="#d8b06a" />
      <circle cx="50" cy="50" r="45" fill="#ecd39f" />
      <g className="assembly-sauce">
        <circle cx="50" cy="50" r="41" fill={base.fill} />
        {base.spots &&
          [[38, 40, 3], [60, 58, 3.5], [56, 34, 2], [36, 62, 2.5], [66, 42, 2], [46, 70, 2.5]].map(([cx, cy, r]) => (
            <circle key={`${cx}`} cx={cx} cy={cy} r={r} fill={base.spots} opacity="0.45" />
          ))}
      </g>
      {pieces.map((piece, i) => (
        <g key={piece.key} transform={`translate(${piece.x.toFixed(2)} ${piece.y.toFixed(2)}) rotate(${piece.rotate}) scale(${piece.scale.toFixed(2)})`}>
          <g className="assembly-drop" style={{ animationDelay: `${(fallStart + (i / pieces.length) * fallWindow).toFixed(2)}s` }}>
            {piece.art.draw(piece.variant)}
          </g>
        </g>
      ))}
    </svg>
  );
}
