import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { freshDb } from "./fresh-db";
import { cancelOrder, createOrder, getOrderView, OrderError } from "@/server/orders";
import { quoteCart } from "@/server/quote";

let db: PrismaClient;
let ids: { size: string; dough: string; marg: string; parma: string; soda: string };

/** Terça, 20h em São Paulo: loja aberta. */
const open = new Date("2026-12-15T20:00:00-03:00");
const closed = new Date("2026-12-14T20:00:00-03:00");

beforeAll(async () => {
  db = await freshDb(inject("databaseUrl"));
  ids = {
    size: (await db.pizzaSize.findUniqueOrThrow({ where: { name: "Grande" } })).id,
    dough: (await db.dough.findFirstOrThrow()).id,
    marg: (await db.flavor.findUniqueOrThrow({ where: { slug: "margherita" } })).id,
    parma: (await db.flavor.findUniqueOrThrow({ where: { slug: "parma-rucula" } })).id,
    soda: (await db.product.findUniqueOrThrow({ where: { slug: "refrigerante-lata" } })).id,
  };
});

beforeEach(async () => {
  await db.order.deleteMany();
  await db.coupon.update({ where: { code: "BEMVINDO10" }, data: { usesCount: 0, maxUses: null, active: true } });
  await db.storeSettings.update({ where: { id: 1 }, data: { pricingMode: "AVERAGE", acceptsOrders: true } });
});

afterAll(() => db.$disconnect());

const pizza = () => ({ kind: "PIZZA" as const, sizeId: ids.size, doughId: ids.dough, flavorIds: [ids.marg, ids.parma], quantity: 1 });
const soda = (quantity = 2) => ({ kind: "PRODUCT" as const, productId: ids.soda, quantity });
/** meio a meio 63,50 + dois refrigerantes 14,00 = 77,50 */
const order = (patch: object = {}) => ({
  items: [pizza(), soda()],
  fulfillment: "DELIVERY" as const,
  neighborhood: "Urbanova",
  street: "Rua das Flores",
  addressNumber: "10",
  customerName: "Maria Teste",
  customerPhone: "12999990000",
  paymentMethod: "CARD_ON_DELIVERY" as const,
  expectedTotalCents: 8650,
  ...patch,
});
const codeOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return "OK";
  } catch (error) {
    if (error instanceof OrderError) return error.code;
    throw error;
  }
};

describe("quoteCart", () => {
  it("soma itens, cupom e taxa do bairro", async () => {
    const quote = await quoteCart(db, { items: [pizza(), soda()], fulfillment: "DELIVERY", neighborhood: "Urbanova", couponCode: "bemvindo10" }, open);
    expect(quote).toMatchObject({ subtotalCents: 7750, discountCents: 775, deliveryFeeCents: 900, totalCents: 7875, belowMinimum: false });
    expect(quote.coupon).toEqual({ code: "BEMVINDO10", ok: true });
  });

  it("explica por que um cupom não vale, sem cobrar diferente", async () => {
    const quote = await quoteCart(db, { items: [soda(1)], couponCode: "BEMVINDO10" }, open);
    expect(quote).toMatchObject({ discountCents: 0, totalCents: 700, coupon: { ok: false } });
  });
});

describe("createOrder", () => {
  it("grava o pedido com valores do banco e a fotografia dos itens", async () => {
    const { token } = await createOrder(db, order(), open);
    expect(token).toMatch(/^[\w-]{32}$/);
    const saved = await db.order.findUniqueOrThrow({
      where: { trackingToken: token },
      include: { items: { include: { flavors: { orderBy: { position: "asc" } } } }, events: true, deliveryZone: true },
    });
    expect(saved).toMatchObject({ subtotalCents: 7750, deliveryFeeCents: 900, totalCents: 8650, status: "RECEIVED", paymentStatus: "PENDING" });
    expect(saved.deliveryZone?.name).toBe("Região Oeste");
    expect(saved.events).toHaveLength(1);
    const line = saved.items.find((i) => i.kind === "PIZZA")!;
    expect(line.flavors.map((f) => [f.flavorName, f.priceCents])).toEqual([["Margherita", 5800], ["Parma e rúcula", 6900]]);
  });

  it("não muda o pedido quando o sabor é renomeado depois", async () => {
    const { token } = await createOrder(db, order(), open);
    await db.flavor.update({ where: { id: ids.marg }, data: { name: "Outro nome" } });
    const view = await getOrderView(db, token);
    await db.flavor.update({ where: { id: ids.marg }, data: { name: "Margherita" } });
    expect(JSON.stringify(view)).toContain("Margherita");
  });

  it.each([
    ["loja fechada", {}, closed, "STORE_CLOSED"],
    ["total diferente do que a tela mostrou", { expectedTotalCents: 100 }, open, "PRICE_CHANGED"],
    ["bairro não atendido", { neighborhood: "Outro Lugar" }, open, "UNAVAILABLE_AREA"],
    ["entrega abaixo do mínimo", () => ({ items: [soda(1)], expectedTotalCents: 1600 }), open, "BELOW_MINIMUM"],
    ["cupom inválido", { couponCode: "NAOEXISTE" }, open, "COUPON_REJECTED"],
    ["troco menor que o total", { paymentMethod: "CASH", changeForCents: 5000 }, open, "INVALID_CHANGE"],
  ])("recusa: %s", async (_name, change, now, code) => {
    const patch = typeof change === "function" ? change() : change;
    expect(await codeOf(createOrder(db, order(patch), now))).toBe(code);
    expect(await db.order.count()).toBe(0);
  });

  it("recusa quando os pedidos estão pausados", async () => {
    await db.storeSettings.update({ where: { id: 1 }, data: { acceptsOrders: false } });
    expect(await codeOf(createOrder(db, order(), open))).toBe("STORE_CLOSED");
  });

  it("retirada não cobra taxa nem guarda endereço", async () => {
    const { token } = await createOrder(db, order({ fulfillment: "PICKUP", expectedTotalCents: 7750 }), open);
    const saved = await db.order.findUniqueOrThrow({ where: { trackingToken: token } });
    expect(saved).toMatchObject({ deliveryFeeCents: 0, street: null, neighborhood: null });
  });

  it("respeita o limite do cupom mesmo com pedidos simultâneos", async () => {
    await db.coupon.update({ where: { code: "BEMVINDO10" }, data: { maxUses: 2 } });
    const input = order({ couponCode: "BEMVINDO10", expectedTotalCents: 7875 });
    const results = await Promise.all(Array.from({ length: 6 }, () => codeOf(createOrder(db, input, open))));
    expect(results.filter((r) => r === "OK")).toHaveLength(2);
    expect(await db.order.count()).toBe(2);
    expect((await db.coupon.findUniqueOrThrow({ where: { code: "BEMVINDO10" } })).usesCount).toBe(2);
  });
});

describe("acompanhamento e cancelamento", () => {
  it("a visão pública não traz telefone, rua nem IDs internos", async () => {
    const { token } = await createOrder(db, order(), open);
    const text = JSON.stringify(await getOrderView(db, token));
    expect(text).not.toMatch(/12999990000|Rua das Flores|trackingToken|flavorId|productId/);
    expect(await getOrderView(db, "token-que-nao-existe")).toBeNull();
  });

  it("cancela um pedido recebido uma única vez e devolve o cupom", async () => {
    const { token } = await createOrder(db, order({ couponCode: "BEMVINDO10", expectedTotalCents: 7875 }), open);
    await cancelOrder(db, token);
    expect((await getOrderView(db, token))?.status).toBe("CANCELED");
    expect((await db.coupon.findUniqueOrThrow({ where: { code: "BEMVINDO10" } })).usesCount).toBe(0);
    expect(await codeOf(cancelOrder(db, token))).toBe("CANNOT_CANCEL");
  });

  it("não cancela depois que o preparo começou", async () => {
    const { token } = await createOrder(db, order(), open);
    await db.order.update({ where: { trackingToken: token }, data: { status: "PREPARING" } });
    expect(await codeOf(cancelOrder(db, token))).toBe("CANNOT_CANCEL");
  });
});

describe("combos", () => {
  it("grava o combo com preço fechado e o que veio junto", async () => {
    const combo = await db.combo.findUniqueOrThrow({ where: { slug: "combo-casal" } });
    const calabresa = await db.flavor.findUniqueOrThrow({ where: { slug: "calabresa" } });
    const item = { kind: "COMBO" as const, comboId: combo.id, flavorIds: [ids.marg, calabresa.id], doughId: ids.dough, quantity: 1 };
    const { token } = await createOrder(db, order({ items: [item], fulfillment: "PICKUP", expectedTotalCents: 5490 }), open);
    const saved = await db.order.findUniqueOrThrow({ where: { trackingToken: token }, include: { items: { include: { flavors: true } } } });
    expect(saved.totalCents).toBe(5490);
    expect(saved.items[0]).toMatchObject({ kind: "COMBO", name: "Combo Casal", includes: ["2× Refrigerante lata 350 ml"], sizeName: "Média" });
    expect(saved.items[0]!.flavors).toHaveLength(2);
  });

  it("recusa sabor fora do combo e promoção fora do dia", async () => {
    const casal = await db.combo.findUniqueOrThrow({ where: { slug: "combo-casal" } });
    const quarta = await db.combo.findUniqueOrThrow({ where: { slug: "quarta-do-pepperoni" } });
    const pizza = (comboId: string, flavorIds: string[]) => ({ items: [{ kind: "COMBO" as const, comboId, flavorIds, doughId: ids.dough, quantity: 1 }] });
    await expect(quoteCart(db, pizza(casal.id, [ids.parma]), open)).rejects.toMatchObject({ code: "FLAVOR_NOT_IN_COMBO" });
    // "open" é uma terça; a promoção é de quarta
    await expect(quoteCart(db, pizza(quarta.id, [ids.marg]), open)).rejects.toMatchObject({ code: "COMBO_UNAVAILABLE" });
    const wednesday = new Date("2026-12-16T20:00:00-03:00");
    expect((await quoteCart(db, pizza(quarta.id, [ids.marg]), wednesday)).totalCents).toBe(6490);
  });
});
