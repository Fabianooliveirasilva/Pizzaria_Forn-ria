import { describe, expect, it } from "vitest";
import { type ComboRule, priceCombo } from "@/server/combo-pricing";
import { type PizzaCatalog, PricingError } from "@/server/pizza-pricing";

const catalog: PizzaCatalog = {
  sizes: [
    { id: "media", name: "Média", maxFlavors: 2, active: true },
    { id: "grande", name: "Grande", maxFlavors: 3, active: true },
  ],
  flavors: [
    { id: "marg", name: "Margherita", available: true, groupId: "trad", prices: { media: 4600, grande: 5800 } },
    { id: "calab", name: "Calabresa", available: true, groupId: "trad", prices: { media: 4600 } },
    { id: "parma", name: "Parma", available: true, groupId: "esp", prices: { media: 5600 } },
    { id: "fora", name: "Em falta", available: false, groupId: "trad", prices: { media: 4600 } },
  ],
  crusts: [{ id: "catupiry", name: "Catupiry", active: true, prices: { media: 800 } }],
  doughs: [{ id: "trad", name: "Tradicional", active: true }],
};

const combo: ComboRule = {
  id: "casal",
  name: "Combo Casal",
  active: true,
  days: [],
  sizeId: "media",
  groupIds: ["trad"],
  priceCents: 5490,
  items: [{ name: "Refrigerante lata", quantity: 2, available: true }],
};

/** 2026-12-15 é uma terça (dia 2) em São Paulo. */
const tuesday = new Date("2026-12-15T20:00:00-03:00");
const input = { comboId: "casal", flavorIds: ["marg", "calab"], doughId: "trad", quantity: 1 };
const codeOf = (rule: Partial<ComboRule>, patch: object = {}) => {
  try {
    priceCombo(catalog, { ...combo, ...rule }, { ...input, ...patch }, tuesday);
    return "OK";
  } catch (error) {
    if (error instanceof PricingError) return error.code;
    throw error;
  }
};

describe("priceCombo", () => {
  it("cobra o preço fechado do combo, mais a borda, e lista o que vem junto", () => {
    expect(priceCombo(catalog, combo, { ...input, crustId: "catupiry", quantity: 2 }, tuesday)).toMatchObject({
      name: "Combo Casal",
      sizeName: "Média",
      unitPriceCents: 5490 + 800,
      lineTotalCents: (5490 + 800) * 2,
      includes: ["2× Refrigerante lata"],
      flavors: [{ name: "Margherita" }, { name: "Calabresa" }],
    });
  });

  it("vale só nos dias marcados, pelo horário de São Paulo", () => {
    expect(codeOf({ days: [2] })).toBe("OK");
    expect(codeOf({ days: [3] })).toBe("COMBO_UNAVAILABLE");
    // 04h UTC de quarta = 01h de quarta em São Paulo
    expect(() => priceCombo(catalog, { ...combo, days: [3] }, input, new Date("2026-12-16T04:00:00Z"))).not.toThrow();
  });

  it.each([
    ["combo desativado", { active: false }, {}, "COMBO_UNAVAILABLE"],
    ["item incluso em falta", { items: [{ name: "Refri", quantity: 1, available: false }] }, {}, "COMBO_UNAVAILABLE"],
    ["sabor de grupo fora do combo", {}, { flavorIds: ["parma"] }, "FLAVOR_NOT_IN_COMBO"],
    ["sabor em falta", {}, { flavorIds: ["fora"] }, "FLAVOR_UNAVAILABLE"],
    ["sabores demais para o tamanho", { sizeId: "media" }, { flavorIds: ["marg", "calab", "fora"] }, "INVALID_FLAVOR_COUNT"],
    ["sabor repetido", {}, { flavorIds: ["marg", "marg"] }, "DUPLICATE_FLAVOR"],
    ["quantidade inválida", {}, { quantity: 0 }, "INVALID_QUANTITY"],
  ])("recusa %s", (_name, rule, patch, code) => {
    expect(codeOf(rule, patch)).toBe(code);
  });
});
