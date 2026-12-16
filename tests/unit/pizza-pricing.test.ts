import { describe, expect, it } from "vitest";
import { type PizzaCatalog, type PizzaInput, pricePizza, PricingError } from "@/server/pizza-pricing";

const catalog: PizzaCatalog = {
  sizes: [
    { id: "broto", name: "Broto", maxFlavors: 1, active: true },
    { id: "media", name: "Média", maxFlavors: 2, active: true },
    { id: "grande", name: "Grande", maxFlavors: 3, active: true },
    { id: "velho", name: "Antigo", maxFlavors: 2, active: false },
  ],
  flavors: [
    { id: "marg", name: "Margherita", available: true, prices: { broto: 3200, media: 4600, grande: 5800 } },
    { id: "parma", name: "Parma", available: true, prices: { media: 5601, grande: 6900 } },
    { id: "funghi", name: "Funghi", available: true, prices: { grande: 6000 } },
    { id: "fora", name: "Em falta", available: false, prices: { media: 4600 } },
  ],
  crusts: [
    { id: "catupiry", name: "Catupiry", active: true, prices: { media: 800, grande: 1000 } },
    { id: "cheddar", name: "Cheddar", active: false, prices: { media: 800 } },
  ],
  doughs: [
    { id: "trad", name: "Tradicional", active: true },
    { id: "integral", name: "Integral", active: false },
  ],
};

const base: PizzaInput = { sizeId: "media", flavorIds: ["marg"], doughId: "trad", quantity: 1 };
const price = (input: Partial<PizzaInput>, mode: "AVERAGE" | "HIGHEST" = "AVERAGE") =>
  pricePizza(catalog, { ...base, ...input }, mode);
const codeOf = (input: Partial<PizzaInput>) => {
  try {
    price(input);
  } catch (error) {
    if (error instanceof PricingError) return error.code;
    throw error;
  }
  return "OK";
};

describe("pricePizza: valor", () => {
  it("cobra o preço do sabor no tamanho escolhido", () => {
    expect(price({}).unitPriceCents).toBe(4600);
    expect(price({ sizeId: "grande" }).unitPriceCents).toBe(5800);
  });

  it("cobra a média dos sabores, arredondando meio centavo para cima", () => {
    // (4600 + 5601) / 2 = 5100,5
    expect(price({ flavorIds: ["marg", "parma"] }).unitPriceCents).toBe(5101);
  });

  it("calcula a média de três sabores", () => {
    // (5800 + 6900 + 6000) / 3 = 6233,33
    expect(price({ sizeId: "grande", flavorIds: ["marg", "parma", "funghi"] }).unitPriceCents).toBe(6233);
  });

  it("cobra o sabor mais caro quando configurado", () => {
    expect(price({ flavorIds: ["marg", "parma"] }, "HIGHEST").unitPriceCents).toBe(5601);
  });

  it("soma a borda depois do cálculo dos sabores e multiplica pela quantidade", () => {
    const line = price({ flavorIds: ["marg", "parma"], crustId: "catupiry", quantity: 3 });
    expect(line.unitPriceCents).toBe(5101 + 800);
    expect(line.lineTotalCents).toBe((5101 + 800) * 3);
  });

  it("devolve a fotografia dos nomes e preços para o pedido", () => {
    expect(price({ flavorIds: ["marg", "parma"], crustId: "catupiry", notes: "  sem cortar  " })).toMatchObject({
      sizeName: "Média",
      doughName: "Tradicional",
      crustName: "Catupiry",
      crustPriceCents: 800,
      notes: "sem cortar",
      flavors: [
        { flavorId: "marg", name: "Margherita", priceCents: 4600 },
        { flavorId: "parma", name: "Parma", priceCents: 5601 },
      ],
    });
  });
});

describe("pricePizza: recusas", () => {
  it.each([
    ["tamanho inexistente", { sizeId: "x" }, "INVALID_SIZE"],
    ["tamanho inativo", { sizeId: "velho" }, "INVALID_SIZE"],
    ["nenhum sabor", { flavorIds: [] }, "INVALID_FLAVOR_COUNT"],
    ["dois sabores no broto", { sizeId: "broto", flavorIds: ["marg", "parma"] }, "INVALID_FLAVOR_COUNT"],
    ["três sabores na média", { flavorIds: ["marg", "parma", "funghi"] }, "INVALID_FLAVOR_COUNT"],
    ["sabor repetido", { flavorIds: ["marg", "marg"] }, "DUPLICATE_FLAVOR"],
    ["sabor inexistente", { flavorIds: ["x"] }, "FLAVOR_UNAVAILABLE"],
    ["sabor em falta", { flavorIds: ["fora"] }, "FLAVOR_UNAVAILABLE"],
    ["sabor sem preço no tamanho", { flavorIds: ["funghi"] }, "FLAVOR_UNAVAILABLE"],
    ["borda inexistente", { crustId: "x" }, "INVALID_CRUST"],
    ["borda inativa", { crustId: "cheddar" }, "INVALID_CRUST"],
    ["borda sem preço no tamanho", { sizeId: "broto", crustId: "catupiry" }, "INVALID_CRUST"],
    ["massa inativa", { doughId: "integral" }, "INVALID_DOUGH"],
    ["quantidade zero", { quantity: 0 }, "INVALID_QUANTITY"],
    ["quantidade fracionada", { quantity: 1.5 }, "INVALID_QUANTITY"],
    ["quantidade acima do limite", { quantity: 21 }, "INVALID_QUANTITY"],
  ] as const)("%s", (_name, input, code) => {
    expect(codeOf(input as Partial<PizzaInput>)).toBe(code);
  });
});
