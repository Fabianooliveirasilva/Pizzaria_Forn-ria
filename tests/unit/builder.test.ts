import { describe, expect, it } from "vitest";
import { fitSelection, toggleFlavor } from "@/lib/builder";

const sizes = [
  { id: "broto", maxFlavors: 1 },
  { id: "grande", maxFlavors: 3 },
];
const flavors = [
  { id: "a", available: true, prices: { broto: 1, grande: 2 } },
  { id: "b", available: true, prices: { grande: 2 } },
  { id: "c", available: false, prices: { broto: 1, grande: 2 } },
];

describe("fitSelection", () => {
  it("mantém o que cabe no tamanho", () => {
    expect(fitSelection(["a", "b"], sizes[1]!, flavors)).toEqual(["a", "b"]);
  });

  it("corta o excedente e tira sabor que não é vendido no tamanho ou está em falta", () => {
    expect(fitSelection(["b", "a"], sizes[0]!, flavors)).toEqual(["a"]);
    expect(fitSelection(["c", "a", "x"], sizes[1]!, flavors)).toEqual(["a"]);
  });
});

describe("toggleFlavor", () => {
  it("adiciona e remove", () => {
    expect(toggleFlavor(["a"], "b", 3)).toEqual(["a", "b"]);
    expect(toggleFlavor(["a", "b"], "a", 3)).toEqual(["b"]);
  });

  it("com um sabor só, troca", () => {
    expect(toggleFlavor(["a"], "b", 1)).toEqual(["b"]);
  });

  it("não passa do limite", () => {
    expect(toggleFlavor(["a", "b"], "c", 2)).toEqual(["a", "b"]);
  });
});
