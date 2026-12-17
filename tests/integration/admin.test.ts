import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { freshDb } from "./fresh-db";
import { advanceOrder, ensureAdmin, listAdminOrders } from "@/server/admin";
import { resources } from "@/server/admin-resources";
import { createOrder } from "@/server/orders";
import { quoteCart } from "@/server/quote";

let db: PrismaClient;
const now = new Date("2026-12-15T20:00:00-03:00");

beforeAll(async () => {
  db = await freshDb(inject("databaseUrl"));
  await db.order.deleteMany();
  await db.coupon.update({ where: { code: "BEMVINDO10" }, data: { usesCount: 0, maxUses: null } });
  await db.storeSettings.update({ where: { id: 1 }, data: { pricingMode: "AVERAGE", acceptsOrders: true } });
});

afterAll(() => db.$disconnect());

const placeOrder = async (patch: object = {}) => {
  const soda = await db.product.findUniqueOrThrow({ where: { slug: "refrigerante-lata" } });
  const { token } = await createOrder(
    db,
    {
      items: [{ kind: "PRODUCT", productId: soda.id, quantity: 10 }],
      fulfillment: "PICKUP",
      customerName: "Painel",
      customerPhone: "12999990000",
      paymentMethod: "CARD_ON_DELIVERY",
      expectedTotalCents: 7000,
      ...patch,
    },
    now,
  );
  return db.order.findUniqueOrThrow({ where: { trackingToken: token } });
};

describe("pedidos no painel", () => {
  it("avança o status, registra o histórico e dá baixa no pagamento na entrega", async () => {
    const order = await placeOrder();
    for (const [from, to] of [["RECEIVED", "PREPARING"], ["PREPARING", "IN_OVEN"], ["IN_OVEN", "READY_FOR_PICKUP"], ["READY_FOR_PICKUP", "DELIVERED"]] as const) {
      expect(await advanceOrder(db, order.id, from, to)).toBe("OK");
    }
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { events: true } });
    expect(saved).toMatchObject({ status: "DELIVERED", paymentStatus: "PAID" });
    expect(saved.events).toHaveLength(5);
  });

  it("dois operadores ao mesmo tempo: só um consegue, e pular etapa é recusado", async () => {
    const order = await placeOrder();
    const results = await Promise.all([
      advanceOrder(db, order.id, "RECEIVED", "PREPARING"),
      advanceOrder(db, order.id, "RECEIVED", "PREPARING"),
    ]);
    expect(results.sort()).toEqual(["OK", "STALE"]);
    expect(await advanceOrder(db, order.id, "PREPARING", "DELIVERED")).toBe("INVALID");
    expect(await db.orderStatusEvent.count({ where: { orderId: order.id } })).toBe(2);
  });

  it("cancelar pelo painel devolve o uso do cupom", async () => {
    const order = await placeOrder({ couponCode: "BEMVINDO10", expectedTotalCents: 6300 });
    expect(await advanceOrder(db, order.id, "RECEIVED", "CANCELED")).toBe("OK");
    expect((await db.coupon.findUniqueOrThrow({ where: { code: "BEMVINDO10" } })).usesCount).toBe(0);
    expect((await listAdminOrders(db)).finished.map((o) => o.id)).toContain(order.id);
  });
});

describe("cadastros", () => {
  const flavorInput = async (cents: number) => ({
    name: "Sabor do Painel",
    ingredients: "Teste.",
    groupId: (await db.flavorGroup.findFirstOrThrow()).id,
    imageUrl: null,
    isAvailable: true,
    isFeatured: false,
    toppings: ["molho-tomate", "mucarela"],
    prices: Object.fromEntries((await db.pizzaSize.findMany()).map((s) => [s.id, cents])),
  });

  it("o preço alterado vale na cotação seguinte, e o sabor excluído sai de venda", async () => {
    const flavors = resources.flavors!;
    const { id } = await flavors.create(db, flavors.schema.parse(await flavorInput(5000)));
    const size = await db.pizzaSize.findUniqueOrThrow({ where: { name: "Grande" } });
    const dough = await db.dough.findFirstOrThrow();
    const quote = () => quoteCart(db, { items: [{ kind: "PIZZA", sizeId: size.id, doughId: dough.id, flavorIds: [id], quantity: 1 }] }, now);

    expect((await quote()).totalCents).toBe(5000);
    await flavors.update(db, id, flavors.schema.parse(await flavorInput(5500)));
    expect((await quote()).totalCents).toBe(5500);
    await flavors.remove!(db, id);
    await expect(quote()).rejects.toThrow();
    // o nome fica livre para um sabor novo
    await flavors.create(db, flavors.schema.parse(await flavorInput(5000)));
  });

  it("recusa imagem de fora do site e valores fora do limite", () => {
    const { flavors, sizes, coupons } = resources;
    expect(flavors!.schema.safeParse({ name: "x", ingredients: "x", groupId: "g", imageUrl: "https://mal.test/a.webp", isAvailable: true, isFeatured: false, prices: {} }).success).toBe(false);
    expect(sizes!.schema.safeParse({ name: "X", diameterCm: 30, slices: 6, maxFlavors: 9, active: true, sortOrder: 0 }).success).toBe(false);
    expect(coupons!.schema.safeParse({ code: "X10", description: "x", type: "PERCENT", value: 150, minOrderCents: 0, maxUses: null, active: true, isPublic: false }).success).toBe(false);
  });
});

describe("conta administradora", () => {
  it("é criada pelo seed, mas uma conta já existente nunca é promovida", async () => {
    await db.user.deleteMany();
    expect(await ensureAdmin(db, "dona@teste.local", "senha-bem-longa-123")).toBe("CREATED");
    expect(await ensureAdmin(db, "dona@teste.local", "senha-bem-longa-123")).toBe("EXISTS");
    await db.user.create({ data: { id: "intruso", name: "x", email: "intruso@teste.local" } });
    expect(await ensureAdmin(db, "intruso@teste.local", "senha-bem-longa-123")).toBe("NOT_ADMIN");
    expect((await db.user.findUniqueOrThrow({ where: { id: "intruso" } })).role).toBe("customer");
    await expect(ensureAdmin(db, "a@b.co", "curta")).rejects.toThrow("12");
  });
});
