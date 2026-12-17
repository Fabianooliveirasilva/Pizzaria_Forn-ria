/**
 * Desenhos dos ingredientes, em unidades do disco (viewBox 100×100). Cada um é desenhado em torno de (0, 0).
 * `count` é a quantidade na pizza inteira; numa fração cai proporcionalmente menos.
 */
import type { Topping } from "@/lib/toppings";

type Art = { count: number; size?: [number, number]; draw: (variant: number) => React.ReactNode };

const leaf = (fill: string, vein: string) => (
  <>
    <path d="M-3.4 0 C-2 -2.6 2 -2.6 3.4 0 C2 2.6 -2 2.6 -3.4 0Z" fill={fill} />
    <path d="M-3 0 H3" stroke={vein} strokeWidth="0.35" />
  </>
);

export const toppingArt: Record<Exclude<Topping, "molho-tomate" | "molho-branco" | "base-chocolate">, Art> = {
  mucarela: {
    count: 9,
    size: [0.9, 1.4],
    draw: (v) => <path d={v % 2 ? "M-4 -1 C-3 -4 3 -4 4 -1 C5 2 1 4 -1 3.6 C-4 3 -5 1 -4 -1Z" : "M-3.6 -2 C-1 -4.4 4 -3 3.6 0 C3.2 3.4 -2 4 -3.6 1.6 C-4.6 0 -4.4 -1 -3.6 -2Z"} fill="#fbf3dc" />,
  },
  manjericao: { count: 6, draw: () => leaf("#2f7a35", "#5fa35a") },
  "tomate-cereja": {
    count: 7,
    draw: () => (
      <>
        <circle r="2.6" fill="#d6362a" />
        <circle r="1.7" fill="#f0705a" />
        <circle cx="-0.6" cy="-0.3" r="0.35" fill="#fbe0a8" />
        <circle cx="0.7" cy="0.4" r="0.35" fill="#fbe0a8" />
      </>
    ),
  },
  calabresa: {
    count: 10,
    draw: () => (
      <>
        <circle r="3" fill="#a83a2e" />
        <circle r="2.5" fill="#c4503f" />
        {[[-1, -0.8], [0.9, -0.4], [-0.2, 1], [1, 1.2], [-1.3, 0.8]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="0.35" fill="#f4d3c6" />
        ))}
      </>
    ),
  },
  cebola: { count: 7, draw: () => <ellipse rx="3" ry="2.2" fill="none" stroke="#f4efe2" strokeWidth="0.8" /> },
  "cebola-roxa": { count: 7, draw: () => <ellipse rx="3" ry="2.2" fill="none" stroke="#9b3f83" strokeWidth="0.9" /> },
  azeitona: { count: 8, draw: () => <circle r="1.4" fill="none" stroke="#1d1b19" strokeWidth="1.1" /> },
  bacon: {
    count: 8,
    draw: () => (
      <>
        <path d="M-4 -0.8 Q-2 -2.4 0 -0.8 T4 -0.8 V1 Q2 2.6 0 1 T-4 1Z" fill="#b8423b" />
        <path d="M-4 0.1 Q-2 -1.5 0 0.1 T4 0.1" fill="none" stroke="#f3c7b8" strokeWidth="0.5" />
      </>
    ),
  },
  pepperoni: {
    count: 10,
    draw: () => (
      <>
        <circle r="3.1" fill="#9e2a20" />
        <circle r="2.6" fill="#b8352a" />
        <circle cx="-1" cy="-0.6" r="0.4" fill="#7c1d16" />
        <circle cx="0.8" cy="0.9" r="0.4" fill="#7c1d16" />
      </>
    ),
  },
  presunto: {
    count: 6,
    draw: () => <path d="M-4.4 -1.6 C-2 -3.2 2 -2.4 4.4 -1.2 L3.4 2 C1 1.2 -2 1.6 -4 2.4Z" fill="#eaa29d" stroke="#d98580" strokeWidth="0.3" />,
  },
  parma: {
    count: 6,
    draw: () => (
      <>
        <path d="M-4.6 -1 C-2.4 -3 2.2 -1.8 4.6 -2.4 L4 1.4 C1.6 2.4 -2 0.4 -4.2 1.8Z" fill="#c4545a" />
        <path d="M-4.2 -0.6 C-2 -2.4 2 -1.2 4.4 -1.8" fill="none" stroke="#f6e3e0" strokeWidth="0.5" />
      </>
    ),
  },
  ovo: {
    count: 4,
    draw: () => (
      <>
        <ellipse rx="3.6" ry="2.6" fill="#fffdf6" />
        <circle cx="0.4" r="1.4" fill="#f2b52b" />
      </>
    ),
  },
  frango: {
    count: 10,
    size: [0.8, 1.2],
    draw: (v) => <path d={v % 2 ? "M-2 -1.6 L1.8 -2 L2.4 1 L-0.4 2.2 L-2.4 0.6Z" : "M-2.2 -1 L0.6 -2.2 L2.2 -0.2 L1.2 2 L-1.8 1.6Z"} fill="#dcb57f" stroke="#b98f57" strokeWidth="0.3" />,
  },
  rucula: {
    count: 9,
    draw: () => <path d="M-4 0 L-2.6 -1.6 L-2 -0.4 L-0.6 -2 L0 -0.6 L1.4 -2 L1.8 -0.4 L3.2 -1.4 L4 0 L0 1.4Z" fill="#4b8a37" />,
  },
  parmesao: { count: 7, draw: () => <path d="M-2.6 -1.4 L2.8 -2 L1.6 1.8 L-2 1.4Z" fill="#f4e9bd" stroke="#e0d29a" strokeWidth="0.3" /> },
  cogumelo: {
    count: 8,
    draw: () => (
      <>
        <path d="M-3 0 C-3 -2.6 3 -2.6 3 0 Z" fill="#c9a476" />
        <path d="M-1 0 H1 V2.2 H-1Z" fill="#e6d2b0" />
      </>
    ),
  },
  linguica: {
    count: 12,
    size: [0.7, 1.2],
    draw: (v) => <path d={v % 2 ? "M-1.6 -1.2 L1.4 -1.6 L1.8 1 L-1 1.6Z" : "M-1.4 -1.6 L1.6 -0.8 L1 1.6 L-1.8 0.8Z"} fill="#8c4a2e" />,
  },
  abobrinha: {
    count: 7,
    draw: () => (
      <>
        <circle r="3" fill="#3f7a35" />
        <circle r="2.4" fill="#dfe8a8" />
        <circle r="0.9" fill="none" stroke="#b9c97a" strokeWidth="0.4" strokeDasharray="0.4 0.5" />
      </>
    ),
  },
  pimentao: { count: 6, draw: () => <path d="M-3 -1 C-2 -3 2 -3 3 -1 C3.6 1 1.6 3 0 2.2 C-1.6 3 -3.6 1 -3 -1Z" fill="none" stroke="#d3301f" strokeWidth="0.9" /> },
  oregano: { count: 40, size: [0.6, 1], draw: () => <rect x="-0.5" y="-0.25" width="1" height="0.5" rx="0.2" fill="#5d7a2c" /> },
  "cheiro-verde": { count: 30, size: [0.6, 1], draw: () => <rect x="-0.7" y="-0.3" width="1.4" height="0.6" rx="0.3" fill="#3c8f3c" /> },
  morango: {
    count: 9,
    draw: () => (
      <>
        <path d="M0 3 C-3.6 0.6 -3.4 -2.8 0 -2 C3.4 -2.8 3.6 0.6 0 3Z" fill="#d42a36" />
        <path d="M0 2 C-1.6 0.6 -1.6 -1 0 -0.8 C1.6 -1 1.6 0.6 0 2Z" fill="#f6a3a6" />
      </>
    ),
  },
  "chocolate-branco": {
    count: 5,
    draw: () => <path d="M-5 0 Q-3.4 -2 -1.6 0 T1.8 0 T5 0" fill="none" stroke="#fbf6ea" strokeWidth="0.8" strokeLinecap="round" />,
  },
  confete: {
    count: 20,
    size: [0.8, 1.1],
    draw: (v) => <circle r="1.3" fill={["#e23b3b", "#f2b52b", "#3a9b4e", "#2f6fd1", "#8a4fc9", "#f07a2a"][v % 6]} stroke="#00000030" strokeWidth="0.25" />,
  },
  marshmallow: {
    count: 12,
    draw: () => (
      <>
        <rect x="-1.8" y="-1.8" width="3.6" height="3.6" rx="1.2" fill="#fffaf2" />
        <path d="M-1.4 1.2 H1.4" stroke="#e7c9a3" strokeWidth="0.5" strokeLinecap="round" />
      </>
    ),
  },
  banana: {
    count: 10,
    draw: () => (
      <>
        <circle r="2.7" fill="#f6e7a6" stroke="#e8cf74" strokeWidth="0.4" />
        <circle r="0.9" fill="none" stroke="#c9b264" strokeWidth="0.35" strokeDasharray="0.3 0.4" />
      </>
    ),
  },
  canela: { count: 45, size: [0.5, 1], draw: () => <circle r="0.45" fill="#7b4421" /> },
};

export const bases: Partial<Record<Topping, { fill: string; spots?: string }>> = {
  "molho-tomate": { fill: "#b8321f", spots: "#cf4a2f" },
  "molho-branco": { fill: "#f3ead2", spots: "#e9dcbb" },
  "base-chocolate": { fill: "#4a2716", spots: "#5f3420" },
};
