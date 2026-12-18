import { describe, expect, it } from "vitest";
import { addEntry, parseStoredCart, setQuantity } from "@/lib/cart";
import { newId } from "@/lib/id";
import { phone } from "@/schemas/order";
import { parseBRL } from "@/lib/money";

const entry = (flavorIds: string[] = ["a"], quantity = 1) => ({
  label: "Pizza",
  discs: [],
  item: { kind: "PIZZA" as const, sizeId: "g", doughId: "t", flavorIds, quantity },
});

describe("carrinho", () => {
  it("soma a quantidade de itens idênticos e separa os diferentes", () => {
    let cart = addEntry([], entry(), "1");
    cart = addEntry(cart, entry(), "2");
    cart = addEntry(cart, entry(["b"]), "3");
    expect(cart.map((e) => [e.id, e.item.quantity])).toEqual([["1", 2], ["3", 1]]);
  });

  it("respeita os limites de quantidade e de linhas", () => {
    const full = addEntry([], entry(["a"], 20), "1");
    expect(addEntry(full, entry(), "2")[0]!.item.quantity).toBe(20);
    expect(setQuantity(full, "1", 99)[0]!.item.quantity).toBe(20);
    expect(setQuantity(full, "1", 0)).toEqual([]);
    let cart = full;
    for (let i = 0; i < 40; i++) cart = addEntry(cart, entry([`f${i}`]), `n${i}`);
    expect(cart).toHaveLength(30);
  });

  it("descarta um conteúdo salvo adulterado", () => {
    const good = addEntry([], entry(), "1");
    expect(parseStoredCart(good)).toEqual(good);
    expect(parseStoredCart([{ id: "1", item: { kind: "PIZZA", quantity: -5 } }])).toEqual([]);
    expect(parseStoredCart("lixo")).toEqual([]);
  });
});

describe("parseBRL", () => {
  it.each([["100", 10000], ["100,50", 10050], ["R$ 1.234,5", 123450], ["", undefined], ["abc", undefined]] as const)("%s", (text, cents) => {
    expect(parseBRL(text)).toBe(cents);
  });
});

describe("newId", () => {
  it("gera ids únicos mesmo sem crypto.randomUUID (site aberto por http fora do localhost)", () => {
    const original = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
    try {
      const ids = new Set(Array.from({ length: 500 }, () => newId()));
      expect(ids.size).toBe(500);
      expect([...ids][0]).toMatch(/^[0-9a-f-]{36}$/);
    } finally {
      Object.defineProperty(crypto, "randomUUID", { value: original, configurable: true });
    }
  });
});

describe("telefone", () => {
  it.each([
    ["(12) 99999-0000", "12999990000"],
    ["12 99999 0000", "12999990000"],
    ["(12) 3333-4444", "1233334444"],
    ["+55 12 99999-0000", "12999990000"],
    ["5512999990000", "12999990000"],
    ["+55 (12) 3333-4444", "1233334444"],
  ])("aceita %s", (input, digits) => {
    expect(phone.parse(input)).toBe(digits);
  });

  it.each(["99999-0000", "abc", "", "123", "+44 20 7946 0958", "551299999000011"])("recusa %j", (input) => {
    expect(phone.safeParse(input).success).toBe(false);
  });
});
